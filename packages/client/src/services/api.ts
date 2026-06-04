import axios from 'axios'
import { DatosCotizacion, ResultadoCotizador, DecodificacionPatente } from '@multicotizador/shared'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

export async function cotizar(datos: DatosCotizacion): Promise<ResultadoCotizador> {
  const { data } = await api.post<ResultadoCotizador>('/cotizar', datos)
  return data
}

export async function decodificarPatente(patente: string): Promise<DecodificacionPatente> {
  const patenteNorm = patente.replace(/\s/g, '').toUpperCase()
  const { data } = await api.get<DecodificacionPatente>(`/patente/${patenteNorm}`)
  return data
}

export async function obtenerCotizaciones() {
  const { data } = await api.get('/cotizaciones')
  return data
}
