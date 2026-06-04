import axios from 'axios'
import { DatosCotizacion, RespuestaCotizacion, TipoCobertura, NOMBRES_COBERTURA } from '@multicotizador/shared'
import { AdaptadorAseguradora } from '../AdaptadorAseguradora'
import { config } from '../../config'

// Federación Patronal: equilibrada, muy fuerte en interior del país
const FACTOR_PRECIO = 0.98

const PRECIOS_BASE_ARS: Record<TipoCobertura, number> = {
  RC: 24000,
  TC: 42000,
  TR_FRANQUICIA: 85000,
}

const FRANQUICIAS_ARS: Partial<Record<TipoCobertura, number>> = {
  TR_FRANQUICIA: 300000,
}

const BENEFICIOS: Record<TipoCobertura, string[]> = {
  RC: [
    'Responsabilidad Civil Obligatoria',
    'Asistencia en ruta básica',
    'Cobertura médica básica ocupantes',
  ],
  TC: [
    'RC Obligatoria',
    'Robo e incendio total',
    'Granizo',
    'Asistencia en ruta 24hs',
    'Cobertura médica ocupantes ampliada',
    'Gestoría de multas',
  ],
  TR_FRANQUICIA: [
    'RC Obligatoria ampliada',
    'Robo e incendio total y parcial',
    'Daños propios',
    'Cristales',
    'Granizo e inundación',
    'Asistencia en ruta 24hs',
    'Auto de reemplazo (5 días)',
    'Cobertura médica ocupantes',
    'Gestoría de trámites y multas',
  ],
}

export class FederacionPatronalAdaptador implements AdaptadorAseguradora {
  readonly id = 'federacion-patronal'
  readonly nombre = 'Federación Patronal'
  readonly usarMock: boolean

  constructor() {
    this.usarMock = config.mocks.federacionPatronal
  }

  async cotizar(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    if (this.usarMock) {
      return this.cotizarMock(datos)
    }

    // TODO: PENDIENTE-API — Reemplazar por llamada a la API real de Federación Patronal
    // Ver README.md sección "Federación Patronal — API Real"
    return this.cotizarConAPI(datos)
  }

  // TODO: PENDIENTE-API — Implementar cuando se obtengan las credenciales
  private async cotizarConAPI(_datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    const { endpoint, usuario, clave, codigoProductor } = config.federacionPatronal

    if (!endpoint || !usuario || !clave) {
      throw new Error('Credenciales de Federación Patronal no configuradas')
    }

    // PENDIENTE-API: verificar si Federación Patronal tiene API REST o SOAP
    // y ajustar el formato del request/response en consecuencia
    const payload = {
      // codigoProductor,
      // ...mapear DatosCotizacion al formato de Federación Patronal
    }

    const response = await axios.post(`${endpoint}/cotizador/automotor`, payload, {
      auth: { username: usuario, password: clave },
      headers: {
        'X-Codigo-Productor': codigoProductor ?? '',
        'Content-Type': 'application/json',
      },
      timeout: 8000,
    })

    // PENDIENTE-API: mapear response al formato RespuestaCotizacion[]
    void response
    return []
  }

  private async cotizarMock(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    await delay(350 + Math.random() * 350)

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
