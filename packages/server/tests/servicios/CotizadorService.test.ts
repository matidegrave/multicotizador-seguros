import { describe, it, expect, vi, beforeEach } from 'vitest'
import { DatosCotizacion, RespuestaCotizacion } from '@multicotizador/shared'

// Mock de prisma para no necesitar DB en los tests unitarios
vi.mock('../../src/db/cliente', () => ({
  prisma: {
    cliente: {
      upsert: vi.fn().mockResolvedValue({ id: 'cliente-test-123' }),
    },
    cotizacion: {
      create: vi.fn().mockResolvedValue({ id: 'cotizacion-test-456' }),
    },
  },
}))

// Mock del registro de adaptadores para controlar qué devuelve cada uno
vi.mock('../../src/adaptadores/registro', () => ({
  obtenerAdaptadoresActivos: vi.fn(),
}))

import { CotizadorService } from '../../src/servicios/CotizadorService'
import { obtenerAdaptadoresActivos } from '../../src/adaptadores/registro'

const datosEjemplo: DatosCotizacion = {
  nombre: 'Ana',
  apellido: 'García',
  dni: '32111222',
  fechaNacimiento: '1990-06-20',
  telefono: '+54 9 11 9999-8888',
  localidad: 'Córdoba',
  codigoPostal: '5000',
  patente: 'CD789EF',
  marca: 'Volkswagen',
  modelo: 'Polo',
  anio: 2022,
  uso: 'particular',
  coberturas: ['RC', 'TC'],
}

function crearAdaptadorMock(id: string, nombre: string, resultados: RespuestaCotizacion[]) {
  return {
    id,
    nombre,
    usarMock: true,
    cotizar: vi.fn().mockResolvedValue(resultados),
  }
}

function crearResultadoMock(
  aseguradoraId: string,
  nombre: string,
  cobertura: 'RC' | 'TC',
  precio: number
): RespuestaCotizacion {
  return {
    aseguradoraId,
    aseguradoraNombre: nombre,
    cobertura,
    coberturaNombre: cobertura,
    premioMensual: precio,
    premioAnual: precio * 12,
    beneficios: [],
    estado: 'ok',
    esMock: true,
  }
}

describe('CotizadorService', () => {
  let service: CotizadorService

  beforeEach(() => {
    service = new CotizadorService()
    vi.clearAllMocks()
  })

  it('cotiza en paralelo y devuelve resultados de todas las compañías', async () => {
    const adaptadorA = crearAdaptadorMock('comp-a', 'Compañía A', [
      crearResultadoMock('comp-a', 'Compañía A', 'RC', 20000),
      crearResultadoMock('comp-a', 'Compañía A', 'TC', 40000),
    ])
    const adaptadorB = crearAdaptadorMock('comp-b', 'Compañía B', [
      crearResultadoMock('comp-b', 'Compañía B', 'RC', 18000),
      crearResultadoMock('comp-b', 'Compañía B', 'TC', 38000),
    ])

    vi.mocked(obtenerAdaptadoresActivos).mockReturnValue([adaptadorA, adaptadorB])

    const resultado = await service.cotizar(datosEjemplo)
    expect(resultado.resultados).toHaveLength(4) // 2 coberturas × 2 compañías
  })

  it('ordena por precio dentro de cada cobertura', async () => {
    const adaptadorA = crearAdaptadorMock('comp-a', 'Compañía A', [
      crearResultadoMock('comp-a', 'Compañía A', 'RC', 25000),
    ])
    const adaptadorB = crearAdaptadorMock('comp-b', 'Compañía B', [
      crearResultadoMock('comp-b', 'Compañía B', 'RC', 20000),
    ])

    vi.mocked(obtenerAdaptadoresActivos).mockReturnValue([adaptadorA, adaptadorB])

    const resultado = await service.cotizar(datosEjemplo)
    const resultadosRC = resultado.resultados.filter((r) => r.cobertura === 'RC')
    expect(resultadosRC[0].premioMensual).toBeLessThanOrEqual(resultadosRC[1].premioMensual)
  })

  it('identifica correctamente el mejor precio por cobertura', async () => {
    const adaptadorA = crearAdaptadorMock('comp-a', 'Compañía A', [
      crearResultadoMock('comp-a', 'Compañía A', 'RC', 25000),
    ])
    const adaptadorB = crearAdaptadorMock('comp-b', 'Compañía B', [
      crearResultadoMock('comp-b', 'Compañía B', 'RC', 20000),
    ])

    vi.mocked(obtenerAdaptadoresActivos).mockReturnValue([adaptadorA, adaptadorB])

    const resultado = await service.cotizar(datosEjemplo)
    expect(resultado.mejoresPorCobertura.RC?.aseguradoraId).toBe('comp-b')
    expect(resultado.mejoresPorCobertura.RC?.premioMensual).toBe(20000)
  })

  it('sigue cotizando si una compañía falla', async () => {
    const adaptadorOk = crearAdaptadorMock('comp-ok', 'Compañía OK', [
      crearResultadoMock('comp-ok', 'Compañía OK', 'RC', 20000),
      crearResultadoMock('comp-ok', 'Compañía OK', 'TC', 40000),
    ])
    const adaptadorError = {
      id: 'comp-error',
      nombre: 'Compañía Error',
      usarMock: true,
      cotizar: vi.fn().mockRejectedValue(new Error('API caída')),
    }

    vi.mocked(obtenerAdaptadoresActivos).mockReturnValue([adaptadorOk, adaptadorError])

    const resultado = await service.cotizar(datosEjemplo)

    const resultadosOk = resultado.resultados.filter((r) => r.estado === 'ok')
    const resultadosError = resultado.resultados.filter((r) => r.estado === 'error')

    expect(resultadosOk.length).toBeGreaterThan(0)
    expect(resultadosError.length).toBeGreaterThan(0)
    expect(resultadosError[0].aseguradoraId).toBe('comp-error')
  })

  it('las compañías con error quedan al final de la lista', async () => {
    const adaptadorOk = crearAdaptadorMock('comp-ok', 'Compañía OK', [
      crearResultadoMock('comp-ok', 'Compañía OK', 'RC', 20000),
    ])
    const adaptadorError = {
      id: 'comp-error',
      nombre: 'Compañía Error',
      usarMock: true,
      cotizar: vi.fn().mockRejectedValue(new Error('Error')),
    }

    vi.mocked(obtenerAdaptadoresActivos).mockReturnValue([adaptadorError, adaptadorOk])

    const resultado = await service.cotizar(datosEjemplo)
    const resultadosRC = resultado.resultados.filter((r) => r.cobertura === 'RC')
    expect(resultadosRC[0].estado).toBe('ok')
    expect(resultadosRC[resultadosRC.length - 1].estado).toBe('error')
  })

  it('genera un mensaje de WhatsApp no vacío', async () => {
    const adaptador = crearAdaptadorMock('comp-a', 'Compañía A', [
      crearResultadoMock('comp-a', 'Compañía A', 'RC', 20000),
    ])

    vi.mocked(obtenerAdaptadoresActivos).mockReturnValue([adaptador])

    const resultado = await service.cotizar(datosEjemplo)
    expect(resultado.mensajeWhatsApp.length).toBeGreaterThan(50)
    expect(resultado.mensajeWhatsApp).toContain('COTIZACIÓN')
  })
})
