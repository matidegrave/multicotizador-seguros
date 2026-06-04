import { describe, it, expect } from 'vitest'
import { MercantilAndinaAdaptador } from '../../src/adaptadores/mercantil-andina/MercantilAndinaAdaptador'
import { SanCristobalAdaptador } from '../../src/adaptadores/san-cristobal/SanCristobalAdaptador'
import { AllianzAdaptador } from '../../src/adaptadores/allianz/AllianzAdaptador'
import { FederacionPatronalAdaptador } from '../../src/adaptadores/federacion-patronal/FederacionPatronalAdaptador'
import { DatosCotizacion } from '@multicotizador/shared'

const datosEjemplo: DatosCotizacion = {
  nombre: 'Juan',
  apellido: 'Pérez',
  dni: '28456789',
  fechaNacimiento: '1985-03-15',
  telefono: '+54 9 11 1234-5678',
  localidad: 'Buenos Aires',
  codigoPostal: '1425',
  patente: 'AB123CD',
  marca: 'Toyota',
  modelo: 'Corolla',
  anio: 2021,
  uso: 'particular',
  coberturas: ['RC', 'TC', 'TR_FRANQUICIA'],
}

const adaptadores = [
  new MercantilAndinaAdaptador(),
  new SanCristobalAdaptador(),
  new AllianzAdaptador(),
  new FederacionPatronalAdaptador(),
]

describe('Adaptadores — mock', () => {
  for (const adaptador of adaptadores) {
    describe(adaptador.nombre, () => {
      it('devuelve un resultado por cada cobertura solicitada', async () => {
        const resultados = await adaptador.cotizar(datosEjemplo)
        expect(resultados).toHaveLength(datosEjemplo.coberturas.length)
      })

      it('todos los resultados tienen estado ok', async () => {
        const resultados = await adaptador.cotizar(datosEjemplo)
        expect(resultados.every((r) => r.estado === 'ok')).toBe(true)
      })

      it('los premios mensuales son positivos', async () => {
        const resultados = await adaptador.cotizar(datosEjemplo)
        expect(resultados.every((r) => r.premioMensual > 0)).toBe(true)
      })

      it('el premio anual equivale a 12 veces el mensual', async () => {
        const resultados = await adaptador.cotizar(datosEjemplo)
        expect(resultados.every((r) => r.premioAnual === r.premioMensual * 12)).toBe(true)
      })

      it('marca esMock en true', async () => {
        const resultados = await adaptador.cotizar(datosEjemplo)
        expect(resultados.every((r) => r.esMock === true)).toBe(true)
      })

      it('uso comercial sube el precio respecto a particular', async () => {
        const datosComercial = { ...datosEjemplo, uso: 'comercial' as const }
        const [particular, comercial] = await Promise.all([
          adaptador.cotizar(datosEjemplo),
          adaptador.cotizar(datosComercial),
        ])
        const precioParticularRC = particular.find((r) => r.cobertura === 'RC')!.premioMensual
        const precioComercialRC = comercial.find((r) => r.cobertura === 'RC')!.premioMensual
        expect(precioComercialRC).toBeGreaterThan(precioParticularRC)
      })

      it('auto más antiguo tiene precio menor que uno nuevo', async () => {
        const datosViejo = { ...datosEjemplo, anio: 2010 }
        const [nuevo, viejo] = await Promise.all([
          adaptador.cotizar(datosEjemplo),
          adaptador.cotizar(datosViejo),
        ])
        const precioNuevoRC = nuevo.find((r) => r.cobertura === 'RC')!.premioMensual
        const precioViejoRC = viejo.find((r) => r.cobertura === 'RC')!.premioMensual
        expect(precioViejoRC).toBeLessThan(precioNuevoRC)
      })

      it('TR_FRANQUICIA es más caro que RC', async () => {
        const resultados = await adaptador.cotizar(datosEjemplo)
        const rc = resultados.find((r) => r.cobertura === 'RC')!
        const tr = resultados.find((r) => r.cobertura === 'TR_FRANQUICIA')!
        expect(tr.premioMensual).toBeGreaterThan(rc.premioMensual)
      })
    })
  }
})

describe('Comparación de precios entre compañías', () => {
  it('San Cristóbal tiene el precio RC más bajo', async () => {
    const resultados = await Promise.all(
      adaptadores.map((a) => a.cotizar(datosEjemplo))
    )
    const preciosRC = resultados
      .flat()
      .filter((r) => r.cobertura === 'RC')
      .sort((a, b) => a.premioMensual - b.premioMensual)

    expect(preciosRC[0].aseguradoraId).toBe('san-cristobal')
  })

  it('Allianz tiene el precio RC más alto', async () => {
    const resultados = await Promise.all(
      adaptadores.map((a) => a.cotizar(datosEjemplo))
    )
    const preciosRC = resultados
      .flat()
      .filter((r) => r.cobertura === 'RC')
      .sort((a, b) => b.premioMensual - a.premioMensual)

    expect(preciosRC[0].aseguradoraId).toBe('allianz')
  })
})
