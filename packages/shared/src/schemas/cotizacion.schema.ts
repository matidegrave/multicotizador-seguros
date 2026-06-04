import { z } from 'zod'

const anioActual = new Date().getFullYear()

// Acepta patente Mercosur (AB123CD) o formato viejo (ABC123), con o sin espacios
const patenteRegex = /^[A-Z]{2}\d{3}[A-Z]{2}$|^[A-Z]{3}\d{3}$/

export const cotizacionSchema = z.object({
  // ── Titular ──────────────────────────────────────────────────────────────
  nombre: z.string().min(2, 'El nombre debe tener al menos 2 caracteres'),
  apellido: z.string().min(2, 'El apellido debe tener al menos 2 caracteres'),
  dni: z
    .string()
    .regex(/^\d{7,8}$/, 'DNI inválido — debe tener 7 u 8 dígitos sin puntos'),
  fechaNacimiento: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Fecha inválida — usar formato YYYY-MM-DD'),
  telefono: z.string().min(6, 'El teléfono es requerido'),
  email: z
    .string()
    .email('Email inválido')
    .optional()
    .or(z.literal('')),
  localidad: z.string().min(2, 'La localidad es requerida'),
  codigoPostal: z
    .string()
    .regex(/^\d{4}$/, 'Código postal inválido — debe tener 4 dígitos'),

  // ── Vehículo ─────────────────────────────────────────────────────────────
  patente: z
    .string()
    .transform((v) => v.replace(/\s/g, '').toUpperCase())
    .pipe(
      z.string().regex(patenteRegex, 'Patente inválida — formato AB123CD o ABC123')
    ),
  marca: z.string().min(1, 'La marca es requerida'),
  modelo: z.string().min(1, 'El modelo es requerido'),
  anio: z
    .number({ invalid_type_error: 'El año debe ser un número' })
    .int()
    .min(1990, 'Año mínimo: 1990')
    .max(anioActual + 1, `Año máximo: ${anioActual + 1}`),
  version: z.string().optional(),
  codigoInfoauto: z.string().optional(),
  uso: z.enum(['particular', 'comercial']),
  sumaAsegurada: z.number().positive('La suma asegurada debe ser mayor a 0').optional(),

  // ── Coberturas ───────────────────────────────────────────────────────────
  coberturas: z
    .array(z.enum(['RC', 'TC', 'TR_FRANQUICIA']))
    .min(1, 'Seleccioná al menos una cobertura'),
})

export type DatosCotizacionInput = z.infer<typeof cotizacionSchema>
