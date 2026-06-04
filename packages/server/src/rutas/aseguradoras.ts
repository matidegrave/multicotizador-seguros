import { FastifyPluginAsync } from 'fastify'
import { prisma } from '../db/cliente'
import { obtenerAdaptadoresActivos } from '../adaptadores/registro'

export const aseguradorasRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/aseguradoras ─── lista compañías con estado
  fastify.get('/aseguradoras', async (_request, reply) => {
    const [dbRows, adaptadores] = await Promise.all([
      prisma.aseguradora.findMany({ orderBy: { nombre: 'asc' } }),
      Promise.resolve(obtenerAdaptadoresActivos()),
    ])

    // Enriquecer con info del adaptador (usarMock real del proceso)
    const resultado = dbRows.map((row) => ({
      ...row,
      usarMockEfectivo: adaptadores.find((a) => a.id === row.id)?.usarMock ?? row.usarMock,
    }))

    return reply.send(resultado)
  })

  // PATCH /api/aseguradoras/:id ─── activar/desactivar, toggle mock
  fastify.patch('/aseguradoras/:id', async (request, reply) => {
    const { id } = request.params as { id: string }
    const body = request.body as { activa?: boolean; usarMock?: boolean }

    const aseguradora = await prisma.aseguradora.update({
      where: { id },
      data: {
        ...(body.activa !== undefined ? { activa: body.activa } : {}),
        ...(body.usarMock !== undefined ? { usarMock: body.usarMock } : {}),
      },
    })

    return reply.send(aseguradora)
  })
}
