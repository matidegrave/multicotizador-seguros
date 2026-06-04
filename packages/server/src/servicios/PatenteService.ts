import axios from 'axios'
import { DecodificacionPatente } from '@multicotizador/shared'
import { config } from '../config'

/**
 * Decodifica una patente argentina en marca/modelo/año.
 * Actualmente usa un mock con autos de ejemplo.
 * Cuando se contrate Infoauto, solo se reemplaza el cuerpo de buscarEnAPI().
 */
export class PatenteService {
  async decodificar(patente: string): Promise<DecodificacionPatente> {
    const patenteNorm = patente.replace(/\s/g, '').toUpperCase()

    if (config.infoauto.apiKey) {
      return this.buscarEnAPI(patenteNorm)
    }

    return this.buscarEnMock(patenteNorm)
  }

  // TODO: PENDIENTE-API — Implementar cuando se contrate Infoauto u otro proveedor
  private async buscarEnAPI(patente: string): Promise<DecodificacionPatente> {
    const { endpoint, apiKey } = config.infoauto

    // PENDIENTE-API: ajustar la URL y el header según la documentación de Infoauto
    // Infoauto provee datos de: marca, modelo, año, versión, valor de mercado
    const response = await axios.get(`${endpoint}/autos/patente/${patente}`, {
      headers: { 'X-API-Key': apiKey },
      timeout: 5000,
    })

    // PENDIENTE-API: mapear response.data al tipo DecodificacionPatente
    // Ejemplo de mapeo:
    // return {
    //   patente,
    //   marca: response.data.marca,
    //   modelo: response.data.modelo,
    //   anio: response.data.anio,
    //   version: response.data.version,
    //   codigoInfoauto: response.data.codigoInfoauto,
    //   encontrado: true,
    // }

    void response
    return { patente, encontrado: false }
  }

  private buscarEnMock(patente: string): DecodificacionPatente {
    const autos: Record<string, Omit<DecodificacionPatente, 'patente' | 'encontrado'>> = {
      AB123CD: { marca: 'Toyota', modelo: 'Corolla', anio: 2021, version: 'XEi 2.0' },
      BC456DE: { marca: 'Ford', modelo: 'Focus', anio: 2019, version: 'SE 1.6 N' },
      CD789EF: { marca: 'Volkswagen', modelo: 'Polo', anio: 2022, version: 'Trendline 1.6' },
      DE012FG: { marca: 'Chevrolet', modelo: 'Onix', anio: 2023, version: 'LTZ' },
      EF345GH: { marca: 'Peugeot', modelo: '208', anio: 2020, version: 'Feline 1.6' },
      ABC123: { marca: 'Honda', modelo: 'Civic', anio: 2015, version: 'EX 1.8' },
      XYZ789: { marca: 'Renault', modelo: 'Sandero', anio: 2018, version: 'Stepway' },
    }

    const datos = autos[patente]
    if (datos) {
      return { patente, ...datos, encontrado: true }
    }

    return { patente, encontrado: false }
  }
}
