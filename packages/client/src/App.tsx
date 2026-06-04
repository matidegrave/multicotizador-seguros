import PaginaCotizacion from './pages/PaginaCotizacion'

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center gap-3">
          <div className="w-9 h-9 bg-primary-700 rounded-lg flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-sm">MS</span>
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900 leading-tight">
              Multicotizador
            </h1>
            <p className="text-xs text-gray-500 leading-tight">
              Seguros Automotor — Uso interno
            </p>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <PaginaCotizacion />
      </main>

      {/* Footer */}
      <footer className="mt-12 py-4 border-t border-gray-200">
        <p className="text-center text-xs text-gray-400">
          Sistema de uso interno exclusivo del productor asesor de seguros
        </p>
      </footer>
    </div>
  )
}
