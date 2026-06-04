import axios from 'axios'
import { DatosCotizacion, RespuestaCotizacion, TipoCobertura, NOMBRES_COBERTURA } from '@multicotizador/shared'
import { AdaptadorAseguradora } from '../AdaptadorAseguradora'
import { config } from '../../config'

// Allianz: posicionada como premium — mayor precio, mejores coberturas
const FACTOR_PRECIO = 1.08

const PRECIOS_BASE_ARS: Record<TipoCobertura, number> = {
  RC: 24000,
  TC: 42000,
  TR_FRANQUICIA: 85000,
}

const FRANQUICIAS_ARS: Partial<Record<TipoCobertura, number>> = {
  TR_FRANQUICIA: 320000,
}

const BENEFICIOS: Record<TipoCobertura, string[]> = {
  RC: [
    'Responsabilidad Civil Obligatoria',
    'Asistencia en ruta 24hs',
    'Gestoría de trámites',
  ],
  TC: [
    'RC Obligatoria',
    'Robo e incendio total',
    'Granizo',
    'Asistencia en ruta 24hs Premium',
    'Auto de reemplazo (3 días)',
    'Cobertura en viaje internacional',
  ],
  TR_FRANQUICIA: [
    'RC Obligatoria ampliada',
    'Robo e incendio total y parcial',
    'Daños propios sin límite',
    'Cristales full',
    'Granizo',
    'Inundación',
    'Asistencia en ruta 24hs Premium',
    'Auto de reemplazo (7 días)',
    'Cobertura MERCOSUR y Chile',
    'App Allianz Seguros',
  ],
}

export class AllianzAdaptador implements AdaptadorAseguradora {
  readonly id = 'allianz'
  readonly nombre = 'Allianz'
  readonly usarMock: boolean

  constructor() {
    this.usarMock = config.mocks.allianz
  }

  async cotizar(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    if (this.usarMock) {
      return this.cotizarMock(datos)
    }

    // TODO: PENDIENTE-API — Reemplazar por llamada a la API real de Allianz
    // Ver README.md sección "Allianz — API Real"
    return this.cotizarConAPI(datos)
  }

  // TODO: PENDIENTE-API — Implementar cuando se obtengan las credenciales
  private async cotizarConAPI(_datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    const { endpoint, usuario, clave, codigoProductor } = config.allianz

    if (!endpoint || !usuario || !clave) {
      throw new Error('Credenciales de Allianz no configuradas')
    }

    // PENDIENTE-API: Allianz Argentina usa un portal para productores.
    // Consultar con el ejecutivo de cuenta el endpoint y tipo de autenticación (OAuth2 / API Key / Basic).
    const payload = {
      // codigoProductor,
      // ...mapear DatosCotizacion al formato de Allianz
    }

    const response = await axios.post(`${endpoint}/auto/quote`, payload, {
      headers: {
        'API-Key': clave,
        'Producer-Code': codigoProductor ?? '',
        'Content-Type': 'application/json',
      },
      timeout: 8000,
    })

    // PENDIENTE-API: mapear response al formato RespuestaCotizacion[]
    void response
    return []
  }

  private async cotizarMock(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    // Allianz tarda un poco más (simula sistema más complejo)
    await delay(600 + Math.random() * 400)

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

function redondear(n: number): number {
  return Math.round(n / 100) * 100
}
