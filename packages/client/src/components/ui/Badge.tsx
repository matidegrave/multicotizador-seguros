interface BadgeProps {
  variante: 'ok' | 'error' | 'mock' | 'mejor'
  texto: string
}

const clasesVariante = {
  ok: 'bg-green-100 text-green-800',
  error: 'bg-red-100 text-red-700',
  mock: 'bg-amber-100 text-amber-700',
  mejor: 'bg-green-600 text-white',
}

export function Badge({ variante, texto }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${clasesVariante[variante]}`}>
      {texto}
    </span>
  )
}
