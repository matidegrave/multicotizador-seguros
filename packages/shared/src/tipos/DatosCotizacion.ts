import { TipoCobertura } from './Cobertura'

export interface DatosCotizacion {
  // Titular / tomador del seguro
  nombre: string
  apellido: string
  dni: string
  fechaNacimiento: string  // ISO date: YYYY-MM-DD
  telefono: string          // formato WhatsApp: +54 9 11 1234-5678
  email?: string
  localidad: string
  codigoPostal: string

  // Vehículo
  patente: string           // AB123CD (Mercosur) o ABC123 (formato viejo)
  marca: string
  modelo: string
  anio: number
  version?: string
  codigoInfoauto?: string   // TODO: integración Infoauto para valuación
  uso: 'particular' | 'comercial'
  sumaAsegurada?: number    // ARS — requerido para coberturas TR

  // Qué coberturas cotizar
  coberturas: TipoCobertura[]
}

export interface DecodificacionPatente {
  patente: string
  marca?: string
  modelo?: string
  anio?: number
  version?: string
  codigoInfoauto?: string
  encontrado: boolean
}
