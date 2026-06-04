import axios from 'axios'
import { DatosCotizacion, RespuestaCotizacion, TipoCobertura, NOMBRES_COBERTURA } from '@multicotizador/shared'
import { AdaptadorAseguradora } from '../AdaptadorAseguradora'
import { config } from '../../config'

// Factor de precio relativo al mercado. Mercantil Andina: competitiva en RC y TC.
const FACTOR_PRECIO = 0.95

const PRECIOS_BASE_ARS: Record<TipoCobertura, number> = {
  RC: 24000,
  TC: 42000,
  TR_FRANQUICIA: 85000,
}

const FRANQUICIAS_ARS: Partial<Record<TipoCobertura, number>> = {
  TR_FRANQUICIA: 280000,
}

const BENEFICIOS: Record<TipoCobertura, string[]> = {
  RC: ['Responsabilidad Civil Obligatoria', 'Asistencia en ruta básica'],
  TC: [
    'RC Obligatoria',
    'Robo e incendio total',
    'Granizo',
    'Asistencia en ruta 24hs',
    'Gestoría de trámites',
  ],
  TR_FRANQUICIA: [
    'RC Obligatoria',
    'Robo e incendio total y parcial',
    'Daños propios',
    'Cristales',
    'Granizo',
    'Asistencia en ruta 24hs Premium',
    'Auto de reemplazo',
    'Gestoría de trámites',
  ],
}

export class MercantilAndinaAdaptador implements AdaptadorAseguradora {
  readonly id = 'mercantil-andina'
  readonly nombre = 'Mercantil Andina'
  readonly usarMock: boolean

  constructor() {
    this.usarMock = config.mocks.mercantilAndina
  }

  async cotizar(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    if (this.usarMock) {
      return this.cotizarMock(datos)
    }

    // TODO: PENDIENTE-API — Reemplazar este bloque por la llamada real a Mercantil Andina
    // Ver README.md sección "Mercantil Andina — API Real" para el formato de request/response
    return this.cotizarConAPI(datos)
  }

  // ── API REAL ─────────────────────────────────────────────────────────────────
  // TODO: PENDIENTE-API — Implementar cuando se obtengan las credenciales oficiales
  private async cotizarConAPI(_datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    const { endpoint, usuario, clave, codigoProductor } = config.mercantilAndina

    if (!endpoint || !usuario || !clave) {
      throw new Error('Credenciales de Mercantil Andina no configuradas')
    }

    // PENDIENTE-API: construir el payload con el formato exacto que pide la API
    const payload = {
      // codigoProductor,
      // vehiculo: { patente, marca, modelo, anio, uso, codigoInfoauto },
      // tomador: { dni, fechaNacimiento, localidad, cp },
      // coberturas: datos.coberturas,
    }

    // PENDIENTE-API: ajustar la URL, los headers y el formato de auth según la documentación
    const response = await axios.post(`${endpoint}/cotizar`, payload, {
      auth: { username: usuario, password: clave },
      headers: {
        'Content-Type': 'application/json',
        'X-Producer-Code': codigoProductor ?? '',
      },
      timeout: 8000,
    })

    // PENDIENTE-API: transformar response.data al formato RespuestaCotizacion[]
    // Ejemplo de mapeo:
    // return response.data.items.map(item => ({
    //   aseguradoraId: this.id,
    //   aseguradoraNombre: this.nombre,
    //   cobertura: mapearCobertura(item.codCobertura),
    //   coberturaNombre: item.descripcion,
    //   premioMensual: item.premioMensual,
    //   premioAnual: item.premioAnual,
    //   franquicia: item.franquicia,
    //   beneficios: item.beneficios ?? [],
    //   estado: 'ok',
    //   esMock: false,
    // }))

    void response
    return []
  }

  // ── MOCK ──────────────────────────────────────────────────────────────────────
  private async cotizarMock(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    // Simula latencia de red real (400–700ms)
    await delay(400 + Math.random() * 300)

    const anioActual = new Date().getFullYear()
    const factorAntiguedad = Math.max(0.5, 1 - (anioActual - datos.anio) * 0.025)
    const factorUso = datos.uso === 'comercial' ? 1.35 : 1

    return datos.coberturas.map((cobertura) => {
      const base = PRECIOS_BASE_ARS[cobertura]
      const premioMensual = redondear(base * FACTOR_PRECIO * factorAntiguedad * factorUso)

      return {
        aseguradoraId: this.id,
        aseguradoraNombre: this.nombre,
        cobertura,
        coberturaNombre: NOMBRES_COBERTURA[cobertura],
        premioMensual,
        premioAnual: premioMensual * 12,
        franquicia: FRANQUICIAS_ARS[cobertura],
        beneficios: BENEFICIOS[cobertura],
        estado: 'ok',
        esMock: true,
      }
    })
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Redondea al múltiplo de 100 más cercano (precios en ARS)
function redondear(n: number): number {
  return Math.round(n / 100) * 100
}
