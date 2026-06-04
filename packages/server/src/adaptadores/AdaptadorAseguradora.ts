import { DatosCotizacion, RespuestaCotizacion } from '@multicotizador/shared'

/**
 * Contrato que debe cumplir cada adaptador de aseguradora.
 * El resto del sistema (rutas, servicios, frontend) solo conoce esta interfaz.
 *
 * Para agregar una compañía nueva:
 *   1. Crear un archivo en src/adaptadores/<nombre>/NombreAdaptador.ts
 *   2. Implementar esta interfaz
 *   3. Registrar en src/adaptadores/registro.ts
 *   No tocar nada más.
 */
export interface AdaptadorAseguradora {
  /** Identificador único. Debe coincidir con el id en la tabla Aseguradora. */
  readonly id: string

  /** Nombre legible para mostrar en la UI. */
  readonly nombre: string

  /** Si está en true, no llama a la API real — devuelve datos simulados. */
  readonly usarMock: boolean

  /**
   * Cotiza para todas las coberturas solicitadas en datos.coberturas.
   * Devuelve un RespuestaCotizacion por cada cobertura.
   * Nunca debe lanzar una excepción — errores se encapsulan en estado: 'error'.
   */
  cotizar(datos: DatosCotizacion): Promise<RespuestaCotizacion[]>
}
