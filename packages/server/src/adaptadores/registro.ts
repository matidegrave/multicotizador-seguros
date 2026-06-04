import { AdaptadorAseguradora } from './AdaptadorAseguradora'
import { MercantilAndinaAdaptador } from './mercantil-andina/MercantilAndinaAdaptador'
import { SanCristobalAdaptador } from './san-cristobal/SanCristobalAdaptador'
import { AllianzAdaptador } from './allianz/AllianzAdaptador'
import { FederacionPatronalAdaptador } from './federacion-patronal/FederacionPatronalAdaptador'

/**
 * Lista maestra de adaptadores.
 * Para agregar una nueva compañía: instanciarla aquí. Nada más.
 */
const todosLosAdaptadores: AdaptadorAseguradora[] = [
  new MercantilAndinaAdaptador(),
  new SanCristobalAdaptador(),
  new AllianzAdaptador(),
  new FederacionPatronalAdaptador(),
]

/** Devuelve los adaptadores habilitados para cotizar. */
export function obtenerAdaptadoresActivos(): AdaptadorAseguradora[] {
  // Fase 2: leer el flag `activa` desde la base de datos (tabla Aseguradora)
  return todosLosAdaptadores
}

export function obtenerAdaptadorPorId(id: string): AdaptadorAseguradora | undefined {
  return todosLosAdaptadores.find((a) => a.id === id)
}
