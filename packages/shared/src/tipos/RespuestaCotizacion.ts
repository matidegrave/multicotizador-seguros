import { TipoCobertura } from './Cobertura'

export type EstadoCotizacion = 'ok' | 'sin_respuesta' | 'error'

// Lo que devuelve cada adaptador por cada cobertura cotizada
export interface RespuestaCotizacion {
  aseguradoraId: string
  aseguradoraNombre: string
  cobertura: TipoCobertura
  coberturaNombre: string
  premioMensual: number      // ARS
  premioAnual: number        // ARS
  franquicia?: number        // ARS — solo para coberturas que aplica
  beneficios: string[]
  estado: EstadoCotizacion
  error?: string             // mensaje de error si estado !== 'ok'
  esMock: boolean            // true mientras no haya API real conectada
}

// Lo que devuelve el endpoint POST /api/cotizar
export interface ResultadoCotizador {
  cotizacionId: string
  resultados: RespuestaCotizacion[]
  mejoresPorCobertura: Partial<Record<TipoCobertura, RespuestaCotizacion>>
  mensajeWhatsApp: string
  duracionMs: number
}
