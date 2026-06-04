import Fastify from 'fastify'
import cors from '@fastify/cors'
import sensible from '@fastify/sensible'
import { config } from './config'
import { cotizacionesRoutes } from './rutas/cotizaciones'
import { clientesRoutes } from './rutas/clientes'
import { aseguradorasRoutes } from './rutas/aseguradoras'
import { prisma } from './db/cliente'

const server = Fastify({
  logger: {
    level: 'info',
    ...(config.nodeEnv === 'development'
      ? {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:HH:MM:ss',
              ignore: 'pid,hostname',
            },
          },
        }
      : {}),
  },
})

async function bootstrap() {
  await server.register(cors, {
    origin:
      config.nodeEnv === 'development'
        ? ['http://localhost:5173', 'http://127.0.0.1:5173']
        : false,
  })

  await server.register(sensible)

  await server.register(cotizacionesRoutes, { prefix: '/api' })
  await server.register(clientesRoutes, { prefix: '/api' })
  await server.register(aseguradorasRoutes, { prefix: '/api' })

  server.get('/health', async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    env: config.nodeEnv,
  }))

  server.addHook('onClose', async () => {
    await prisma.$disconnect()
  })

  await server.listen({ port: config.port, host: '0.0.0.0' })
  console.log(`\n🚀 Servidor corriendo en http://localhost:${config.port}`)
  console.log(`📋 Health check: http://localhost:${config.port}/health\n`)
}

bootstrap().catch((err) => {
  console.error('❌ Error al iniciar el servidor:', err)
  process.exit(1)
})
