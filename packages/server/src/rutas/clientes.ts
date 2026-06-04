import { FastifyPluginAsync } from 'fastify'
import { clienteSchema } from '@multicotizador/shared'
import { prisma } from '../db/cliente'

export const clientesRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/clientes
  fastify.get('/clientes', async (request, reply) => {
    const { q } = request.query as { q?: string }

    const clientes = await prisma.cliente.findMany({
      where: q
        ? {
            OR: [
              { nombre: { contains: q, mode: 'insensitive' } },
              { apellido: { contains: q, mode: 'insensitive' } },
              { dni: { contains: q } },
              { telefono: { contains: q } },
            ],
          }
        : undefined,
      orderBy: { actualizadoEn: 'desc' },
      take: 50,
      include: { _count: { select: { cotizaciones: true } } },
    })

    return reply.send(clientes)
  })

  // GET /api/clientes/:id
  fastify.get('/clientes/:id', async (request, reply) => {
    const { id } = request.params as { id: string }

    const cliente = await prisma.cliente.findUnique({
      where: { id },
      include: {
        cotizaciones: {
          orderBy: { creadoEn: 'desc' },
          take: 20,
          select: {
            id: true,
            patente: true,
            marca: true,
            modelo: true,
            anio: true,
            creadoEn: true,
            coberturasSolicitadas: true,
            _count: { select: { resultados: true } },
          },
        },
      },
    })

    if (!cliente) {
      return reply.status(404).send({ error: 'Cliente no encontrado' })
    }

    return reply.send(cliente)
  })

  // POST /api/clientes
  fastify.post('/clientes', async (request, reply) => {
    const parse = clienteSchema.safeParse(request.body)
    if (!parse.success) {
      return reply.status(400).send({
        error: 'Datos de cliente inválidos',
        detalles: parse.error.flatten().fieldErrors,
      })
    }

    const { email, ...resto } = parse.data

    try {
      const cliente = await prisma.cliente.create({
        data: {
          ...resto,
          email: email || null,
          fechaNacimiento: new Date(parse.data.fechaNacimiento),
        },
      })
      return reply.status(201).send(cliente)
    } catch (error: unknown) {
      const e = error as { code?: string }
      if (e.code === 'P2002') {
        return reply.status(409).send({ error: 'Ya existe un cliente con ese DNI' })
      }
      throw error
    }
  })

  // PATCH /api/clientes/:id
  fastify.patch('/clientes/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const parse = clienteSchema.partial().safeParse(request.body)
    if (!parse.success) {
      return reply.status(400).send({ error: 'Datos inválidos', detalles: parse.error.flatten() })
    }

    const { email, fechaNacimiento, ...resto } = parse.data

    const cliente = await prisma.cliente.update({
      where: { id },
      data: {
        ...resto,
        ...(email !== undefined ? { email: email || null } : {}),
        ...(fechaNacimiento ? { fechaNacimiento: new Date(fechaNacimiento) } : {}),
      },
    })

    return reply.send(cliente)
  })
}
