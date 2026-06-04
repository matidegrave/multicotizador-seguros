import { useState } from 'react'
import { Button } from '../ui/Button'

interface Props {
  mensaje: string
  telefono?: string
}

export function MensajeWhatsApp({ mensaje, telefono }: Props) {
  const [copiado, setCopiado] = useState(false)

  const copiar = async () => {
    await navigator.clipboard.writeText(mensaje)
    setCopiado(true)
    setTimeout(() => setCopiado(false), 2000)
  }

  // Genera link wa.me si hay teléfono del cliente
  const linkWhatsApp = telefono
    ? `https://wa.me/${telefono.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`
    : null

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">💬</span>
          <h3 className="font-semibold text-gray-800">Mensaje para el cliente</h3>
        </div>
        <div className="flex items-center gap-2">
          {linkWhatsApp && (
            <a
              href={linkWhatsApp}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-colors"
            >
              Abrir en WhatsApp
            </a>
          )}
          <Button variante="secundario" tamaño="sm" onClick={copiar}>
            {copiado ? '✓ Copiado' : 'Copiar texto'}
          </Button>
        </div>
      </div>

      <div className="p-5">
        <pre className="whitespace-pre-wrap text-sm text-gray-700 font-sans leading-relaxed bg-gray-50 rounded-lg p-4 border border-gray-200 max-h-96 overflow-y-auto">
          {mensaje}
        </pre>
        <p className="mt-2 text-xs text-gray-400">
          El texto usa el formato de negrita (*) e itálica (_) de WhatsApp.
        </p>
      </div>
    </div>
  )
}
