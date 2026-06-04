import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { cotizacionSchema, DatosCotizacionInput, TipoCobertura } from '@multicotizador/shared'
import { decodificarPatente } from '../../services/api'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { Spinner } from '../ui/Spinner'

interface Props {
  onCotizar: (datos: DatosCotizacionInput) => void
  cotizando: boolean
}

const COBERTURAS_OPCIONES: { value: TipoCobertura; label: string; descripcion: string }[] = [
  {
    value: 'RC',
    label: 'Responsabilidad Civil',
    descripcion: 'Cobertura obligatoria. Daños a terceros.',
  },
  {
    value: 'TC',
    label: 'Terceros Completo',
    descripcion: 'RC + robo, incendio total, granizo.',
  },
  {
    value: 'TR_FRANQUICIA',
    label: 'Todo Riesgo c/ Franquicia',
    descripcion: 'Máxima cobertura con franquicia deducible.',
  },
]

export function FormularioCotizacion({ onCotizar, cotizando }: Props) {
  const [buscandoPatente, setBuscandoPatente] = useState(false)
  const [mensajePatente, setMensajePatente] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DatosCotizacionInput>({
    resolver: zodResolver(cotizacionSchema),
    defaultValues: {
      uso: 'particular',
      coberturas: ['RC', 'TC', 'TR_FRANQUICIA'],
    },
  })

  const coberturasSel = watch('coberturas') ?? []

  const toggleCobertura = (valor: TipoCobertura) => {
    const actual = coberturasSel as TipoCobertura[]
    if (actual.includes(valor)) {
      setValue('coberturas', actual.filter((c) => c !== valor))
    } else {
      setValue('coberturas', [...actual, valor])
    }
  }

  const buscarPatente = async () => {
    const patente = watch('patente')
    if (!patente || patente.length < 6) return

    setBuscandoPatente(true)
    setMensajePatente(null)

    try {
      const datos = await decodificarPatente(patente)
      if (datos.encontrado) {
        if (datos.marca) setValue('marca', datos.marca)
        if (datos.modelo) setValue('modelo', datos.modelo)
        if (datos.anio) setValue('anio', datos.anio)
        if (datos.version) setValue('version', datos.version)
        if (datos.codigoInfoauto) setValue('codigoInfoauto', datos.codigoInfoauto)
        setMensajePatente(`Vehículo encontrado: ${datos.marca} ${datos.modelo} ${datos.anio}`)
      } else {
        setMensajePatente('Patente no encontrada — completá los datos del vehículo manualmente')
      }
    } catch {
      setMensajePatente('Error al buscar la patente — completá los datos manualmente')
    } finally {
      setBuscandoPatente(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onCotizar)} noValidate className="space-y-6">
      {/* ── PATENTE ───────────────────────────────────────────────── */}
      <Card titulo="Patente del vehículo">
        <div className="flex gap-3 items-end">
          <div className="flex-1">
            <Input
              label="Patente"
              placeholder="AB123CD o ABC123"
              required
              {...register('patente')}
              onChange={(e) => {
                const val = e.target.value.replace(/\s/g, '').toUpperCase()
                setValue('patente', val)
                setMensajePatente(null)
              }}
              error={errors.patente?.message}
              ayuda="Mercosur (AB123CD) o formato antiguo (ABC123)"
            />
          </div>
          <Button
            type="button"
            variante="secundario"
            onClick={buscarPatente}
            cargando={buscandoPatente}
            disabled={buscandoPatente}
            className="flex-shrink-0 mb-0.5"
          >
            {buscandoPatente ? 'Buscando...' : 'Buscar datos'}
          </Button>
        </div>
        {mensajePatente && (
          <p
            className={`mt-2 text-sm ${
              mensajePatente.startsWith('Vehículo') ? 'text-green-700' : 'text-amber-700'
            }`}
          >
            {mensajePatente}
          </p>
        )}
      </Card>

      {/* ── DATOS DEL VEHÍCULO ────────────────────────────────────── */}
      <Card titulo="Datos del vehículo">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="Marca"
            placeholder="Toyota"
            required
            {...register('marca')}
            error={errors.marca?.message}
          />
          <Input
            label="Modelo"
            placeholder="Corolla"
            required
            {...register('modelo')}
            error={errors.modelo?.message}
          />
          <Input
            label="Año"
            type="number"
            placeholder="2021"
            required
            {...register('anio', { valueAsNumber: true })}
            error={errors.anio?.message}
          />
          <Input
            label="Versión"
            placeholder="XEi 2.0 (opcional)"
            {...register('version')}
            error={errors.version?.message}
          />
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">
              Uso <span className="text-red-500">*</span>
            </label>
            <select
              {...register('uso')}
              className="block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="particular">Particular</option>
              <option value="comercial">Comercial</option>
            </select>
            {errors.uso && <p className="text-xs text-red-600">{errors.uso.message}</p>}
          </div>
          <Input
            label="Suma asegurada (ARS)"
            type="number"
            placeholder="Opcional — para Todo Riesgo"
            {...register('sumaAsegurada', { valueAsNumber: true })}
            error={errors.sumaAsegurada?.message}
            ayuda="Requerida para coberturas Todo Riesgo"
          />
        </div>
      </Card>

      {/* ── DATOS DEL TITULAR ─────────────────────────────────────── */}
      <Card titulo="Datos del titular">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="Nombre"
            placeholder="Juan"
            required
            {...register('nombre')}
            error={errors.nombre?.message}
          />
          <Input
            label="Apellido"
            placeholder="Pérez"
            required
            {...register('apellido')}
            error={errors.apellido?.message}
          />
          <Input
            label="DNI"
            placeholder="28456789"
            required
            ayuda="Solo números, sin puntos"
            {...register('dni')}
            error={errors.dni?.message}
          />
          <Input
            label="Fecha de nacimiento"
            type="date"
            required
            {...register('fechaNacimiento')}
            error={errors.fechaNacimiento?.message}
          />
          <Input
            label="Teléfono / WhatsApp"
            placeholder="+54 9 11 1234-5678"
            required
            {...register('telefono')}
            error={errors.telefono?.message}
          />
          <Input
            label="Email"
            type="email"
            placeholder="juan@email.com (opcional)"
            {...register('email')}
            error={errors.email?.message}
          />
          <Input
            label="Localidad"
            placeholder="Buenos Aires"
            required
            {...register('localidad')}
            error={errors.localidad?.message}
          />
          <Input
            label="Código postal"
            placeholder="1425"
            required
            ayuda="4 dígitos"
            {...register('codigoPostal')}
            error={errors.codigoPostal?.message}
          />
        </div>
      </Card>

      {/* ── COBERTURAS A COTIZAR ──────────────────────────────────── */}
      <Card titulo="Coberturas a cotizar">
        {errors.coberturas && (
          <p className="mb-3 text-sm text-red-600">{errors.coberturas.message}</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {COBERTURAS_OPCIONES.map(({ value, label, descripcion }) => {
            const seleccionada = (coberturasSel as TipoCobertura[]).includes(value)
            return (
              <button
                key={value}
                type="button"
                onClick={() => toggleCobertura(value)}
                className={`
                  text-left p-4 rounded-lg border-2 transition-all duration-150 cursor-pointer
                  ${
                    seleccionada
                      ? 'border-primary-600 bg-primary-50'
                      : 'border-gray-200 bg-white hover:border-gray-300'
                  }
                `}
              >
                <div className="flex items-start gap-2">
                  <div
                    className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center
                    ${seleccionada ? 'bg-primary-600 border-primary-600' : 'border-gray-400'}`}
                  >
                    {seleccionada && (
                      <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                        <path
                          d="M2 6l3 3 5-5"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </div>
                  <div>
                    <p className={`text-sm font-medium ${seleccionada ? 'text-primary-700' : 'text-gray-900'}`}>
                      {label}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">{descripcion}</p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </Card>

      {/* ── BOTÓN PRINCIPAL ───────────────────────────────────────── */}
      <div className="flex justify-end">
        <Button
          type="submit"
          tamaño="lg"
          cargando={cotizando}
          disabled={cotizando}
          className="w-full sm:w-auto"
        >
          {cotizando ? (
            <>
              <Spinner tamaño="sm" />
              Cotizando en todas las compañías...
            </>
          ) : (
            'Cotizar en todas las compañías'
          )}
        </Button>
      </div>
    </form>
  )
}
