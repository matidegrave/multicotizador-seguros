export type TipoCobertura = 'RC' | 'TC' | 'TR_FRANQUICIA'

export const NOMBRES_COBERTURA: Record<TipoCobertura, string> = {
  RC: 'Responsabilidad Civil',
  TC: 'Terceros Completo',
  TR_FRANQUICIA: 'Todo Riesgo con Franquicia',
}

export const ORDEN_COBERTURA: TipoCobertura[] = ['RC', 'TC', 'TR_FRANQUICIA']
