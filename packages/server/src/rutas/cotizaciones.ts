import { FastifyPluginAsync } from 'fastify'
import { cotizacionSchema } from '@multicotizador/shared'
import { CotizadorService } from '../servicios/CotizadorService'
import { PatenteService } from '../servicios/PatenteService'
import { prisma } from '../db/cliente'

const cotizadorService = new CotizadorService()
const patenteService = new PatenteService()

export const cotizacionesRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /api/cotizar ─── cotiza en todas las compañías activas
  fastify.post('/cotizar', async (request, reply) => {
    const parse = cotizacionSchema.safeParse(request.body)
    if (!parse.success) {
      return reply.status(400).send({
        error: 'Datos de cotización inválidos',
        detalles: parse.error.flatten().fieldErrors,
      })
    }

    try {
      const resultado = await cotizadorService.cotizar(parse.data)
      return reply.send(resultado)
    } catch (error) {
      fastify.log.error(error, 'Error en CotizadorService')
      return reply.status(500).send({ error: 'Error interno al procesar la cotización' })
    }
  })

  // GET /api/patente/:patente ─── decodifica patente → marca/modelo/año
  fastify.get('/patente/:patente', async (request, reply) => {
    const { patente } = request.params as { patente: string }
    const resultado = await patenteService.decodificar(patente)
    return reply.send(resultado)
  })

  // GET /api/cotizaciones ─── listado paginado
  fastify.get('/cotizaciones', async (request, reply) => {
    const { page = '1', limite = '20', patente, clienteId } = request.query as {
      page?: string
      limite?: string
      patente?: string
      clienteId?: string
    }

    const pagina = Math.max(1, parseInt(page, 10))
    const porPagina = Math.min(50, parseInt(limite, 10))

    const cotizaciones = await prisma.cotizacion.findMany({
      where: {
        ...(patente ? { patente: { contains: patente.toUpperCase() } } : {}),
        ...(clienteId ? { clienteId } : {}),
      },
      orderBy: { creadoEn: 'desc' },
      skip: (pagina - 1) * porPagina,
      take: porPagina,
      include: {
        cliente: { select: { id: true, nombre: true, apellido: true, dni: true, telefono: true } },
        _count: { select: { resultados: true } },
      },
    })

    return reply.send(cotizaciones)
  })

  // GET /api/cotizaciones/:id ─── detalle completo con resultados
  fastify.get('/cotizaciones/:id', async (request, reply) => {
    const { id } = request.params as { id: string }

    const cotizacion = await prisma.cotizacion.findUnique({
      where: { id },
      include: {
        cliente: true,
        resultados: { orderBy: [{ cobertura: 'asc' }, { premioMensual: 'asc' }] },
      },
    })

    if (!cotizacion) {
      return reply.status(404).send({ error: 'Cotización no encontrada' })
    }

    return reply.send(cotizacion)
  })
}
