import { config as dotenvConfig } from 'dotenv'
import { z } from 'zod'
import path from 'path'

// Carga el .env desde la raíz del monorepo (dos niveles arriba de packages/server)
dotenvConfig({ path: path.resolve(__dirname, '../../../../.env') })

const booleanEnv = z
  .string()
  .default('true')
  .transform((v) => v.toLowerCase() !== 'false')

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es requerida'),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  COTIZADOR_TIMEOUT_MS: z.coerce.number().default(10000),

  // ── Flags de mock ──────────────────────────────────────────────────────────
  MOCK_MERCANTIL_ANDINA: booleanEnv,
  MOCK_SAN_CRISTOBAL: booleanEnv,
  MOCK_ALLIANZ: booleanEnv,
  MOCK_FEDERACION_PATRONAL: booleanEnv,

  // ── Credenciales por compañía (opcionales hasta tener la API real) ─────────
  MERCANTIL_ANDINA_ENDPOINT: z.string().optional(),
  MERCANTIL_ANDINA_USUARIO: z.string().optional(),
  MERCANTIL_ANDINA_CLAVE: z.string().optional(),
  MERCANTIL_ANDINA_CODIGO_PRODUCTOR: z.string().optional(),

  SAN_CRISTOBAL_ENDPOINT: z.string().optional(),
  SAN_CRISTOBAL_USUARIO: z.string().optional(),
  SAN_CRISTOBAL_CLAVE: z.string().optional(),
  SAN_CRISTOBAL_CODIGO_PRODUCTOR: z.string().optional(),

  ALLIANZ_ENDPOINT: z.string().optional(),
  ALLIANZ_USUARIO: z.string().optional(),
  ALLIANZ_CLAVE: z.string().optional(),
  ALLIANZ_CODIGO_PRODUCTOR: z.string().optional(),

  FEDERACION_PATRONAL_ENDPOINT: z.string().optional(),
  FEDERACION_PATRONAL_USUARIO: z.string().optional(),
  FEDERACION_PATRONAL_CLAVE: z.string().optional(),
  FEDERACION_PATRONAL_CODIGO_PRODUCTOR: z.string().optional(),

  // ── Infoauto (decodificación de patente y valuación) ──────────────────────
  INFOAUTO_ENDPOINT: z.string().optional(),
  INFOAUTO_API_KEY: z.string().optional(),

  // ── Datos de la oficina ────────────────────────────────────────────────────
  OFICINA_NOMBRE: z.string().default('Oficina de Seguros'),
  OFICINA_TELEFONO: z.string().default(''),
  OFICINA_EMAIL: z.string().default(''),
  OFICINA_DIRECCION: z.string().default(''),
})

const parsed = envSchema.safeParse(process.env)

if (!parsed.success) {
  console.error('❌ Variables de entorno inválidas o faltantes:')
  console.error(JSON.stringify(parsed.error.flatten().fieldErrors, null, 2))
  process.exit(1)
}

const env = parsed.data

export const config = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,
  cotizadorTimeoutMs: env.COTIZADOR_TIMEOUT_MS,

  mocks: {
    mercantilAndina: env.MOCK_MERCANTIL_ANDINA,
    sanCristobal: env.MOCK_SAN_CRISTOBAL,
    allianz: env.MOCK_ALLIANZ,
    federacionPatronal: env.MOCK_FEDERACION_PATRONAL,
  },

  mercantilAndina: {
    endpoint: env.MERCANTIL_ANDINA_ENDPOINT,
    usuario: env.MERCANTIL_ANDINA_USUARIO,
    clave: env.MERCANTIL_ANDINA_CLAVE,
    codigoProductor: env.MERCANTIL_ANDINA_CODIGO_PRODUCTOR,
  },

  sanCristobal: {
    endpoint: env.SAN_CRISTOBAL_ENDPOINT,
    usuario: env.SAN_CRISTOBAL_USUARIO,
    clave: env.SAN_CRISTOBAL_CLAVE,
    codigoProductor: env.SAN_CRISTOBAL_CODIGO_PRODUCTOR,
  },

  allianz: {
    endpoint: env.ALLIANZ_ENDPOINT,
    usuario: env.ALLIANZ_USUARIO,
    clave: env.ALLIANZ_CLAVE,
    codigoProductor: env.ALLIANZ_CODIGO_PRODUCTOR,
  },

  federacionPatronal: {
    endpoint: env.FEDERACION_PATRONAL_ENDPOINT,
    usuario: env.FEDERACION_PATRONAL_USUARIO,
    clave: env.FEDERACION_PATRONAL_CLAVE,
    codigoProductor: env.FEDERACION_PATRONAL_CODIGO_PRODUCTOR,
  },

  infoauto: {
    endpoint: env.INFOAUTO_ENDPOINT,
    apiKey: env.INFOAUTO_API_KEY,
  },

  oficina: {
    nombre: env.OFICINA_NOMBRE,
    telefono: env.OFICINA_TELEFONO,
    email: env.OFICINA_EMAIL,
    direccion: env.OFICINA_DIRECCION,
  },
} as const
