import { ReactNode } from 'react'

interface CardProps {
  titulo?: string
  children: ReactNode
  className?: string
  acciones?: ReactNode
}

export function Card({ titulo, children, className = '', acciones }: CardProps) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-sm ${className}`}>
      {(titulo || acciones) && (
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          {titulo && <h2 className="text-base font-semibold text-gray-900">{titulo}</h2>}
          {acciones && <div>{acciones}</div>}
        </div>
      )}
      <div className="px-6 py-5">{children}</div>
    </div>
  )
}
