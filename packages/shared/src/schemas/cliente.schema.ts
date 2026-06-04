import { z } from 'zod'

export const clienteSchema = z.object({
  nombre: z.string().min(2),
  apellido: z.string().min(2),
  dni: z.string().regex(/^\d{7,8}$/),
  fechaNacimiento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  telefono: z.string().min(6),
  email: z.string().email().optional().or(z.literal('')),
  localidad: z.string().min(2),
  codigoPostal: z.string().regex(/^\d{4}$/),
})

export type ClienteInput = z.infer<typeof clienteSchema>
