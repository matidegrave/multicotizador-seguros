import axios from 'axios'
import { DatosCotizacion, RespuestaCotizacion, TipoCobertura, NOMBRES_COBERTURA } from '@multicotizador/shared'
import { AdaptadorAseguradora } from '../AdaptadorAseguradora'
import { config } from '../../config'

// San Cristóbal: la más competitiva en precio de este grupo
const FACTOR_PRECIO = 0.92

const PRECIOS_BASE_ARS: Record<TipoCobertura, number> = {
  RC: 24000,
  TC: 42000,
  TR_FRANQUICIA: 85000,
}

const FRANQUICIAS_ARS: Partial<Record<TipoCobertura, number>> = {
  TR_FRANQUICIA: 260000,
}

const BENEFICIOS: Record<TipoCobertura, string[]> = {
  RC: ['Responsabilidad Civil Obligatoria', 'Asistencia básica en ruta'],
  TC: [
    'RC Obligatoria',
    'Robo e incendio total',
    'Granizo',
    'Asistencia en ruta 24hs',
    'Defensa penal',
  ],
  TR_FRANQUICIA: [
    'RC Obligatoria',
    'Robo e incendio total y parcial',
    'Daños propios',
    'Cristales',
    'Granizo',
    'Asistencia en ruta 24hs',
    'Auto de reemplazo',
    'Defensa penal',
    'Cobertura en MERCOSUR',
  ],
}

export class SanCristobalAdaptador implements AdaptadorAseguradora {
  readonly id = 'san-cristobal'
  readonly nombre = 'San Cristóbal'
  readonly usarMock: boolean

  constructor() {
    this.usarMock = config.mocks.sanCristobal
  }

  async cotizar(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    if (this.usarMock) {
      return this.cotizarMock(datos)
    }

    // TODO: PENDIENTE-API — Reemplazar por llamada a la API real de San Cristóbal
    // Ver README.md sección "San Cristóbal — API Real"
    return this.cotizarConAPI(datos)
  }

  // TODO: PENDIENTE-API — Implementar cuando se obtengan las credenciales
  private async cotizarConAPI(_datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    const { endpoint, usuario, clave, codigoProductor } = config.sanCristobal

    if (!endpoint || !usuario || !clave) {
      throw new Error('Credenciales de San Cristóbal no configuradas')
    }

    // PENDIENTE-API: construir payload según documentación de San Cristóbal
    const payload = {
      // codigoProductor,
      // ...mapear DatosCotizacion al formato de San Cristóbal
    }

    const response = await axios.post(`${endpoint}/cotizacion/automotor`, payload, {
      headers: {
        Authorization: `Bearer ${clave}`,
        'X-User': usuario,
        'X-Producer': codigoProductor ?? '',
      },
      timeout: 8000,
    })

    // PENDIENTE-API: mapear response al formato RespuestaCotizacion[]
    void response
    return []
  }

  private async cotizarMock(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    await delay(300 + Math.random() * 400)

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
