import { RespuestaCotizacion, ResultadoCotizador, TipoCobertura, NOMBRES_COBERTURA, ORDEN_COBERTURA } from '@multicotizador/shared'
import { Badge } from '../ui/Badge'

interface Props {
  resultado: ResultadoCotizador
}

function formatearPrecio(precio: number): string {
  return `$${precio.toLocaleString('es-AR')}`
}

function GrupoCobertura({
  cobertura,
  resultados,
  mejores,
}: {
  cobertura: TipoCobertura
  resultados: RespuestaCotizacion[]
  mejores: Partial<Record<TipoCobertura, RespuestaCotizacion>>
}) {
  const ok = resultados
    .filter((r) => r.cobertura === cobertura && r.estado === 'ok')
    .sort((a, b) => a.premioMensual - b.premioMensual)

  const errores = resultados.filter(
    (r) => r.cobertura === cobertura && r.estado !== 'ok'
  )

  if (ok.length === 0 && errores.length === 0) return null

  const mejor = mejores[cobertura]

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Encabezado del grupo */}
      <div className="px-5 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-semibold text-gray-800">{NOMBRES_COBERTURA[cobertura]}</h3>
        {mejor && (
          <span className="text-xs text-gray-500">
            Mejor: {formatearPrecio(mejor.premioMensual)}/mes — {mejor.aseguradoraNombre}
          </span>
        )}
      </div>

      {/* Filas de compañías */}
      <div className="divide-y divide-gray-100">
        {ok.map((r, idx) => {
          const esMejor = idx === 0
          return (
            <div
              key={r.aseguradoraId}
              className={`px-5 py-4 flex items-center justify-between gap-4 ${
                esMejor ? 'bg-green-50' : ''
              }`}
            >
              {/* Nombre y badges */}
              <div className="flex items-center gap-2 min-w-0">
                {esMejor && (
                  <span className="text-lg flex-shrink-0" title="Mejor precio">
                    🥇
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-gray-900 text-sm truncate">
                      {r.aseguradoraNombre}
                    </span>
                    {esMejor && <Badge variante="mejor" texto="Mejor precio" />}
                    {r.esMock && <Badge variante="mock" texto="Mock" />}
                  </div>
                  {r.franquicia && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      Franquicia: {formatearPrecio(r.franquicia)}
                    </p>
                  )}
                  {/* Beneficios expandibles */}
                  <details className="mt-1">
                    <summary className="text-xs text-primary-600 cursor-pointer hover:text-primary-700">
                      Ver coberturas incluidas
                    </summary>
                    <ul className="mt-1 space-y-0.5">
                      {r.beneficios.map((b) => (
                        <li key={b} className="text-xs text-gray-600 flex items-start gap-1">
                          <span className="text-green-500 flex-shrink-0 mt-0.5">✓</span>
                          {b}
                        </li>
                      ))}
                    </ul>
                  </details>
                </div>
              </div>

              {/* Precio */}
              <div className="text-right flex-shrink-0">
                <p className={`font-bold text-lg ${esMejor ? 'text-green-700' : 'text-gray-900'}`}>
                  {formatearPrecio(r.premioMensual)}
                  <span className="text-sm font-normal text-gray-500">/mes</span>
                </p>
                <p className="text-xs text-gray-500">
                  {formatearPrecio(r.premioAnual)}/año
                </p>
              </div>
            </div>
          )
        })}

        {/* Compañías con error */}
        {errores.map((r) => (
          <div key={r.aseguradoraId} className="px-5 py-3 flex items-center justify-between gap-4 opacity-60">
            <div className="flex items-center gap-2">
              <span className="text-gray-400">⚠</span>
              <span className="text-sm text-gray-500">{r.aseguradoraNombre}</span>
            </div>
            <Badge variante="error" texto="Sin respuesta" />
          </div>
        ))}
      </div>
    </div>
  )
}

export function TablaResultados({ resultado }: Props) {
  const coberturas = ORDEN_COBERTURA.filter((c) =>
    resultado.resultados.some((r) => r.cobertura === c)
  )

  return (
    <div className="space-y-4">
      {/* Resumen de la cotización */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500">
          Cotización completada en{' '}
          <span className="font-medium text-gray-700">
            {(resultado.duracionMs / 1000).toFixed(1)}s
          </span>
        </p>
        {resultado.resultados.some((r) => r.esMock) && (
          <div className="flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
            <span className="text-xs font-medium">Precios simulados (mock)</span>
          </div>
        )}
      </div>

      {/* Grupos por cobertura */}
      {coberturas.map((cobertura) => (
        <GrupoCobertura
          key={cobertura}
          cobertura={cobertura}
          resultados={resultado.resultados}
          mejores={resultado.mejoresPorCobertura}
        />
      ))}
    </div>
  )
}
