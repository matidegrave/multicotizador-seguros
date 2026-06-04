import {
  DatosCotizacion,
  RespuestaCotizacion,
  ResultadoCotizador,
  TipoCobertura,
  ORDEN_COBERTURA,
} from '@multicotizador/shared'
import { obtenerAdaptadoresActivos } from '../adaptadores/registro'
import { config } from '../config'
import { MensajeService } from './MensajeService'
import { prisma } from '../db/cliente'

const mensajeService = new MensajeService()

export class CotizadorService {
  /**
   * Cotiza en todas las compañías activas en paralelo.
   * Si una compañía falla o tarda más del timeout configurado,
   * sus resultados se marcan como error pero el resto sigue.
   */
  async cotizar(datos: DatosCotizacion): Promise<ResultadoCotizador> {
    const inicio = Date.now()
    const adaptadores = obtenerAdaptadoresActivos()
    const timeoutMs = config.cotizadorTimeoutMs

    // Cada adaptador corre en su propia promise con timeout individual
    const promesas = adaptadores.map((adaptador) =>
      Promise.race([
        adaptador.cotizar(datos),
        crearTimeout(timeoutMs, adaptador.id, adaptador.nombre),
      ]).catch((error): RespuestaCotizacion[] => {
        // Si falla una compañía, devolver un resultado de error por cada cobertura pedida
        return datos.coberturas.map((cobertura) => ({
          aseguradoraId: adaptador.id,
          aseguradoraNombre: adaptador.nombre,
          cobertura,
          coberturaNombre: cobertura,
          premioMensual: 0,
          premioAnual: 0,
          beneficios: [],
          estado: 'error',
          error: error instanceof Error ? error.message : 'Error desconocido',
          esMock: adaptador.usarMock,
        }))
      })
    )

    const resultadosPorCompania = await Promise.all(promesas)
    const todos = resultadosPorCompania.flat()

    // Ordenar por cobertura (RC → TC → TR) y dentro de cada cobertura por precio asc
    const ordenados = ordenarResultados(todos)

    // Identificar el mejor precio por cobertura
    const mejoresPorCobertura = calcularMejores(ordenados)

    // Generar mensaje WhatsApp
    const mensajeWhatsApp = mensajeService.generar(datos, ordenados, mejoresPorCobertura)

    // Persistir en base de datos
    const cotizacionId = await this.guardar(datos, ordenados, mensajeWhatsApp, Date.now() - inicio)

    return {
      cotizacionId,
      resultados: ordenados,
      mejoresPorCobertura,
      mensajeWhatsApp,
      duracionMs: Date.now() - inicio,
    }
  }

  private async guardar(
    datos: DatosCotizacion,
    resultados: RespuestaCotizacion[],
    mensajeWhatsApp: string,
    duracionMs: number
  ): Promise<string> {
    // Buscar o crear cliente por DNI
    let clienteId: string | undefined
    try {
      const cliente = await prisma.cliente.upsert({
        where: { dni: datos.dni },
        update: {
          nombre: datos.nombre,
          apellido: datos.apellido,
          telefono: datos.telefono,
          email: datos.email || null,
          localidad: datos.localidad,
          codigoPostal: datos.codigoPostal,
        },
        create: {
          nombre: datos.nombre,
          apellido: datos.apellido,
          dni: datos.dni,
          fechaNacimiento: new Date(datos.fechaNacimiento),
          telefono: datos.telefono,
          email: datos.email || null,
          localidad: datos.localidad,
          codigoPostal: datos.codigoPostal,
        },
      })
      clienteId = cliente.id
    } catch {
      // Si falla la persistencia del cliente, la cotización igual se guarda
    }

    const cotizacion = await prisma.cotizacion.create({
      data: {
        clienteId: clienteId ?? null,
        patente: datos.patente,
        marca: datos.marca,
        modelo: datos.modelo,
        anio: datos.anio,
        version: datos.version ?? null,
        codigoInfoauto: datos.codigoInfoauto ?? null,
        uso: datos.uso,
        sumaAsegurada: datos.sumaAsegurada ?? null,
        coberturasSolicitadas: datos.coberturas,
        mensajeWhatsApp,
        duracionMs,
        resultados: {
          create: resultados.map((r) => ({
            aseguradoraId: r.aseguradoraId,
            aseguradoraNombre: r.aseguradoraNombre,
            cobertura: r.cobertura,
            coberturaNombre: r.coberturaNombre,
            premioMensual: r.premioMensual,
            premioAnual: r.premioAnual,
            franquicia: r.franquicia ?? null,
            beneficios: r.beneficios,
            estado: r.estado,
            error: r.error ?? null,
            esMock: r.esMock,
          })),
        },
      },
    })

    return cotizacion.id
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function crearTimeout(ms: number, id: string, nombre: string): Promise<never> {
  return new Promise((_, reject) =>
    setTimeout(
      () => reject(new Error(`${nombre}: sin respuesta después de ${ms / 1000}s`)),
      ms
    )
  )
}

function ordenarResultados(resultados: RespuestaCotizacion[]): RespuestaCotizacion[] {
  return [...resultados].sort((a, b) => {
    // Primero ordenar por tipo de cobertura según el orden canónico
    const ordenA = ORDEN_COBERTURA.indexOf(a.cobertura as TipoCobertura)
    const ordenB = ORDEN_COBERTURA.indexOf(b.cobertura as TipoCobertura)
    if (ordenA !== ordenB) return ordenA - ordenB

    // Dentro de la misma cobertura: ok antes que error, luego por precio asc
    if (a.estado === 'ok' && b.estado !== 'ok') return -1
    if (a.estado !== 'ok' && b.estado === 'ok') return 1
    return a.premioMensual - b.premioMensual
  })
}

function calcularMejores(
  resultados: RespuestaCotizacion[]
): Partial<Record<TipoCobertura, RespuestaCotizacion>> {
  const mejores: Partial<Record<TipoCobertura, RespuestaCotizacion>> = {}
  for (const r of resultados) {
    if (r.estado === 'ok' && !mejores[r.cobertura as TipoCobertura]) {
      mejores[r.cobertura as TipoCobertura] = r
    }
  }
  return mejores
}
