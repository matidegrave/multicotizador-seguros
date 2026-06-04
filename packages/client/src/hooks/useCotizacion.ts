import { useMutation } from '@tanstack/react-query'
import { DatosCotizacion, ResultadoCotizador } from '@multicotizador/shared'
import { cotizar } from '../services/api'

export function useCotizacion() {
  const mutation = useMutation<ResultadoCotizador, Error, DatosCotizacion>({
    mutationFn: cotizar,
  })

  return {
    cotizar: mutation.mutate,
    cotizando: mutation.isPending,
    resultado: mutation.data,
    error: mutation.error,
    resetear: mutation.reset,
  }
}
