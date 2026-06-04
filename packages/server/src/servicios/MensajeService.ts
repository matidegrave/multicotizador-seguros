import {
  DatosCotizacion,
  RespuestaCotizacion,
  TipoCobertura,
  NOMBRES_COBERTURA,
  ORDEN_COBERTURA,
} from '@multicotizador/shared'
import { config } from '../config'

/**
 * Genera el texto resumido listo para copiar y enviar por WhatsApp.
 * Usa el formato de negrita/cursiva de WhatsApp (*texto*, _texto_).
 */
export class MensajeService {
  generar(
    datos: DatosCotizacion,
    resultados: RespuestaCotizacion[],
    mejoresPorCobertura: Partial<Record<TipoCobertura, RespuestaCotizacion>>
  ): string {
    const fecha = new Date().toLocaleDateString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    })

    // Coberturas que tienen al menos un resultado ok, en orden canónico
    const coberturasConResultado = ORDEN_COBERTURA.filter((cobertura) =>
      resultados.some((r) => r.cobertura === cobertura)
    )

    const lineas: string[] = [
      '🚗 *COTIZACIÓN DE SEGURO AUTOMOTOR*',
      '',
      `*Vehículo:* ${datos.marca} ${datos.modelo} ${datos.anio} – ${formatearPatente(datos.patente)}`,
      `*Titular:* ${datos.nombre} ${datos.apellido} | DNI: ${formatearDNI(datos.dni)}`,
      `*Uso:* ${datos.uso === 'particular' ? 'Particular' : 'Comercial'}`,
      `*Fecha:* ${fecha}`,
      '',
      '━━━━━━━━━━━━━━━━━━━━━━━━━',
    ]

    for (const cobertura of coberturasConResultado) {
      const ok = resultados
        .filter((r) => r.cobertura === cobertura && r.estado === 'ok')
        .sort((a, b) => a.premioMensual - b.premioMensual)

      const errores = resultados.filter(
        (r) => r.cobertura === cobertura && r.estado !== 'ok'
      )

      lineas.push('')
      lineas.push(`🔵 *${NOMBRES_COBERTURA[cobertura].toUpperCase()}*`)

      ok.forEach((r, idx) => {
        const esMejor = idx === 0
        const precio = formatearPrecio(r.premioMensual)
        const franquicia = r.franquicia ? ` _(franq. ${formatearPrecio(r.franquicia)})_` : ''
        const nombre = abreviarNombre(r.aseguradoraNombre)

        if (esMejor) {
          lineas.push(`🥇 ${nombre} → *${precio}/mes*${franquicia}`)
        } else {
          lineas.push(`   ${nombre} → ${precio}/mes${franquicia}`)
        }
      })

      if (errores.length > 0) {
        errores.forEach((r) => {
          lineas.push(`   ⚠️ ${abreviarNombre(r.aseguradoraNombre)} → sin respuesta`)
        })
      }
    }

    lineas.push('')
    lineas.push('━━━━━━━━━━━━━━━━━━━━━━━━━')
    lineas.push('_Precios en ARS. Cotización válida 30 días._')

    const { nombre, telefono } = config.oficina
    if (telefono) {
      lineas.push(`_Consultas: ${nombre} | ${telefono}_`)
    }

    return lineas.join('\n')
  }
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function formatearPatente(patente: string): string {
  const p = patente.replace(/\s/g, '').toUpperCase()
  if (p.length === 7) return `${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5)}`
  return `${p.slice(0, 3)} ${p.slice(3)}`
}

function formatearDNI(dni: string): string {
  return parseInt(dni, 10).toLocaleString('es-AR')
}

function formatearPrecio(precio: number): string {
  return `$${precio.toLocaleString('es-AR')}`
}

function abreviarNombre(nombre: string): string {
  return nombre === 'Federación Patronal' ? 'Fed. Patronal' : nombre
}
