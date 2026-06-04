import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Ejecutando seed...')

  // ── Compañías aseguradoras ─────────────────────────────────────────────────
  const aseguradoras = [
    {
      id: 'mercantil-andina',
      nombre: 'Mercantil Andina',
      activa: true,
      usarMock: true,
    },
    {
      id: 'san-cristobal',
      nombre: 'San Cristóbal',
      activa: true,
      usarMock: true,
    },
    {
      id: 'allianz',
      nombre: 'Allianz',
      activa: true,
      usarMock: true,
    },
    {
      id: 'federacion-patronal',
      nombre: 'Federación Patronal',
      activa: true,
      usarMock: true,
    },
  ]

  for (const aseguradora of aseguradoras) {
    await prisma.aseguradora.upsert({
      where: { id: aseguradora.id },
      update: {},
      create: aseguradora,
    })
    console.log(`  ✓ Aseguradora: ${aseguradora.nombre}`)
  }

  // ── Cliente de ejemplo ─────────────────────────────────────────────────────
  const clienteEjemplo = await prisma.cliente.upsert({
    where: { dni: '28456789' },
    update: {},
    create: {
      nombre: 'Juan',
      apellido: 'Pérez',
      dni: '28456789',
      fechaNacimiento: new Date('1985-03-15'),
      telefono: '+54 9 11 1234-5678',
      email: 'juan.perez@gmail.com',
      localidad: 'Buenos Aires',
      codigoPostal: '1425',
    },
  })
  console.log(`  ✓ Cliente ejemplo: ${clienteEjemplo.nombre} ${clienteEjemplo.apellido}`)

  console.log('✅ Seed completado')
}

main()
  .catch((e) => {
    console.error('❌ Error en seed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
