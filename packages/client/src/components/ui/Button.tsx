import { ButtonHTMLAttributes } from 'react'
import { Spinner } from './Spinner'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primario' | 'secundario' | 'peligro'
  cargando?: boolean
  tamaño?: 'sm' | 'md' | 'lg'
}

const clasesPorVariante = {
  primario: 'bg-primary-700 text-white hover:bg-primary-800 focus:ring-primary-500',
  secundario: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-primary-500',
  peligro: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
}

const clasesPorTamaño = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
}

export function Button({
  variante = 'primario',
  cargando = false,
  tamaño = 'md',
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || cargando}
      className={`
        inline-flex items-center gap-2 font-medium rounded-lg
        focus:outline-none focus:ring-2 focus:ring-offset-2
        disabled:opacity-60 disabled:cursor-not-allowed
        transition-colors duration-150
        ${clasesPorVariante[variante]}
        ${clasesPorTamaño[tamaño]}
        ${className}
      `}
      {...props}
    >
      {cargando && <Spinner tamaño="sm" />}
      {children}
    </button>
  )
}
