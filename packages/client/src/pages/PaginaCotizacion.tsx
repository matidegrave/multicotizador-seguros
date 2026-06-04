import { useRef } from 'react'
import { DatosCotizacionInput } from '@multicotizador/shared'
import { useCotizacion } from '../hooks/useCotizacion'
import { FormularioCotizacion } from '../components/formulario/FormularioCotizacion'
import { TablaResultados } from '../components/resultados/TablaResultados'
import { MensajeWhatsApp } from '../components/resultados/MensajeWhatsApp'
import { Spinner } from '../components/ui/Spinner'

export default function PaginaCotizacion() {
  const { cotizar, cotizando, resultado, error, resetear } = useCotizacion()
  const resultadosRef = useRef<HTMLDivElement>(null)

  const handleCotizar = (datos: DatosCotizacionInput) => {
    resetear()
    cotizar(datos, {
      onSuccess: () => {
        // Scroll suave hacia los resultados al terminar
        setTimeout(() => {
          resultadosRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 100)
      },
    })
  }

  return (
    <div className="space-y-8">
      {/* Formulario */}
      <FormularioCotizacion onCotizar={handleCotizar} cotizando={cotizando} />

      {/* Estado de carga */}
      {cotizando && (
        <div className="flex flex-col items-center justify-center py-16 gap-4">
          <Spinner tamaño="lg" className="text-primary-600" />
          <div className="text-center">
            <p className="font-medium text-gray-900">Cotizando en todas las compañías...</p>
            <p className="text-sm text-gray-500 mt-1">
              Mercantil Andina · San Cristóbal · Allianz · Federación Patronal
            </p>
          </div>
        </div>
      )}

      {/* Error general */}
      {error && !cotizando && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 flex items-start gap-3">
          <span className="text-red-500 text-xl flex-shrink-0">⚠</span>
          <div>
            <p className="font-medium text-red-800">Error al procesar la cotización</p>
            <p className="text-sm text-red-600 mt-1">{error.message}</p>
            <p className="text-xs text-red-500 mt-2">
              Verificá que el servidor esté corriendo y los datos sean correctos.
            </p>
          </div>
        </div>
      )}

      {/* Resultados */}
      {resultado && !cotizando && (
        <div ref={resultadosRef} className="space-y-6">
          {/* Separador visual */}
          <div className="flex items-center gap-4">
            <div className="flex-1 h-px bg-gray-200" />
            <h2 className="text-base font-semibold text-gray-700 flex-shrink-0">
              Resultados de la cotización
            </h2>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          {/* Tabla comparativa */}
          <TablaResultados resultado={resultado} />

          {/* Mensaje WhatsApp */}
          <MensajeWhatsApp
            mensaje={resultado.mensajeWhatsApp}
            telefono={undefined}
          />

          {/* ID de cotización para seguimiento */}
          <p className="text-center text-xs text-gray-400">
            ID cotización: <span className="font-mono">{resultado.cotizacionId}</span>
          </p>
        </div>
      )}
    </div>
  )
}
