# Multicotizador de Seguros Automotor

Sistema interno para productores asesores de seguros (PAS). Permite cargar los datos de un vehículo **una sola vez** y obtener cotizaciones comparadas de todas las compañías aseguradoras configuradas, más el mensaje listo para enviar al cliente por WhatsApp.

---

## Índice

1. [Requisitos](#requisitos)
2. [Cómo levantar el proyecto local](#cómo-levantar-el-proyecto-local)
3. [Cómo agregar una nueva compañía](#cómo-agregar-una-nueva-compañía)
4. [Cómo reemplazar un mock por la API real](#cómo-reemplazar-un-mock-por-la-api-real)
5. [Compañías — tabla de integración](#compañías--tabla-de-integración)
6. [Estructura del proyecto](#estructura-del-proyecto)
7. [API REST — endpoints disponibles](#api-rest--endpoints-disponibles)
8. [Seguridad y datos personales](#seguridad-y-datos-personales)
9. [Hoja de ruta](#hoja-de-ruta)

---

## Requisitos

| Herramienta | Versión mínima | Para qué |
|---|---|---|
| Node.js | 20.x | Runtime del servidor |
| pnpm | 9.x | Gestor de paquetes del monorepo |
| Docker Desktop | Cualquiera reciente | Base de datos PostgreSQL local |

Instalar pnpm si no lo tenés:
```bash
npm install -g pnpm
```

---

## Cómo levantar el proyecto local

### 1. Clonar e instalar dependencias

```bash
git clone <url-del-repo>
cd multicotizador
pnpm install
```

### 2. Configurar las variables de entorno

```bash
cp .env.example .env
```

Editá `.env` y completá al menos:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/multicotizador"
OFICINA_NOMBRE="Tu Oficina de Seguros"
OFICINA_TELEFONO="+54 9 11 1234-5678"
```

El resto de las variables (`MOCK_*`) ya vienen en `true` por defecto — el sistema funciona con mocks desde el primer momento.

### 3. Levantar la base de datos

```bash
docker compose up -d
```

Esto levanta PostgreSQL en el puerto `5432` y pgAdmin en `http://localhost:5050`.

### 4. Crear las tablas y cargar datos iniciales

```bash
pnpm db:migrate    # crea las tablas
pnpm db:seed       # carga las 4 compañías y un cliente de ejemplo
```

### 5. Levantar servidor y cliente en paralelo

```bash
pnpm dev
```

| Servicio | URL |
|---|---|
| Frontend (React) | http://localhost:5173 |
| API (Fastify) | http://localhost:3000 |
| Health check | http://localhost:3000/health |
| pgAdmin | http://localhost:5050 |

### 6. Correr los tests

```bash
pnpm test
```

---

## Cómo agregar una nueva compañía

El sistema está diseñado para que agregar una compañía sea un cambio de **un solo archivo** (más una línea en el registro).

### Paso 1 — Crear el adaptador

Crear el archivo:
```
packages/server/src/adaptadores/nueva-compania/NuevaCompaniaAdaptador.ts
```

Copiar esta plantilla y completar las partes marcadas:

```typescript
import axios from 'axios'
import { DatosCotizacion, RespuestaCotizacion, TipoCobertura, NOMBRES_COBERTURA } from '@multicotizador/shared'
import { AdaptadorAseguradora } from '../AdaptadorAseguradora'
import { config } from '../../config'

const FACTOR_PRECIO = 1.00  // ← ajustar según competitividad de la compañía

const PRECIOS_BASE_ARS: Record<TipoCobertura, number> = {
  RC: 24000,
  TC: 42000,
  TR_FRANQUICIA: 85000,
}

export class NuevaCompaniaAdaptador implements AdaptadorAseguradora {
  readonly id = 'nueva-compania'            // ← id único, kebab-case
  readonly nombre = 'Nueva Compañía'        // ← nombre para mostrar en la UI
  readonly usarMock: boolean

  constructor() {
    this.usarMock = true  // ← conectar a config cuando tengas las credenciales
  }

  async cotizar(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    if (this.usarMock) return this.cotizarMock(datos)
    return this.cotizarConAPI(datos)
  }

  // TODO: PENDIENTE-API
  private async cotizarConAPI(_datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    // Implementar cuando lleguen las credenciales
    return []
  }

  private async cotizarMock(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
    await new Promise(r => setTimeout(r, 400 + Math.random() * 300))
    const anioActual = new Date().getFullYear()
    const factorAntiguedad = Math.max(0.5, 1 - (anioActual - datos.anio) * 0.025)
    const factorUso = datos.uso === 'comercial' ? 1.35 : 1

    return datos.coberturas.map(cobertura => ({
      aseguradoraId: this.id,
      aseguradoraNombre: this.nombre,
      cobertura,
      coberturaNombre: NOMBRES_COBERTURA[cobertura],
      premioMensual: Math.round(PRECIOS_BASE_ARS[cobertura] * FACTOR_PRECIO * factorAntiguedad * factorUso / 100) * 100,
      premioAnual: 0,  // se calcula abajo
      beneficios: [],
      estado: 'ok',
      esMock: true,
    })).map(r => ({ ...r, premioAnual: r.premioMensual * 12 }))
  }
}
```

### Paso 2 — Registrar el adaptador

Editar `packages/server/src/adaptadores/registro.ts` y agregar **una línea**:

```typescript
import { NuevaCompaniaAdaptador } from './nueva-compania/NuevaCompaniaAdaptador'

const todosLosAdaptadores: AdaptadorAseguradora[] = [
  new MercantilAndinaAdaptador(),
  new SanCristobalAdaptador(),
  new AllianzAdaptador(),
  new FederacionPatronalAdaptador(),
  new NuevaCompaniaAdaptador(),   // ← agregar acá
]
```

### Paso 3 — Agregar la compañía al seed (opcional pero recomendado)

En `packages/server/prisma/seed.ts`, agregar:
```typescript
{ id: 'nueva-compania', nombre: 'Nueva Compañía', activa: true, usarMock: true }
```

Después correr `pnpm db:seed`.

**Eso es todo.** El frontend, la API, la comparación de precios y el mensaje de WhatsApp la van a incluir automáticamente.

---

## Cómo reemplazar un mock por la API real

Cuando una compañía te provea acceso a su API:

### 1. Completar las credenciales en `.env`

```env
MOCK_MERCANTIL_ANDINA=false         ← cambiar a false

MERCANTIL_ANDINA_ENDPOINT=https://api.mercantil.com.ar/cotizador/v1
MERCANTIL_ANDINA_USUARIO=tu_usuario
MERCANTIL_ANDINA_CLAVE=tu_clave_secreta
MERCANTIL_ANDINA_CODIGO_PRODUCTOR=123456
```

### 2. Implementar `cotizarConAPI()` en el adaptador

Abrir `packages/server/src/adaptadores/mercantil-andina/MercantilAndinaAdaptador.ts` y buscar el bloque marcado con `// TODO: PENDIENTE-API`. Completarlo con:

```typescript
private async cotizarConAPI(datos: DatosCotizacion): Promise<RespuestaCotizacion[]> {
  const { endpoint, usuario, clave, codigoProductor } = config.mercantilAndina

  const payload = {
    codigoProductor,
    vehiculo: {
      patente: datos.patente,
      marca: datos.marca,
      // ... mapear según documentación de la compañía
    },
    tomador: {
      dni: datos.dni,
      // ...
    },
    coberturas: datos.coberturas,
  }

  const response = await axios.post(`${endpoint}/cotizar`, payload, {
    auth: { username: usuario!, password: clave! },
    timeout: 8000,
  })

  // Mapear la respuesta al formato RespuestaCotizacion
  return response.data.items.map(item => ({
    aseguradoraId: this.id,
    aseguradoraNombre: this.nombre,
    cobertura: mapearCobertura(item.codCobertura),
    coberturaNombre: item.descripcionCobertura,
    premioMensual: item.premioMensual,
    premioAnual: item.premioAnual,
    franquicia: item.franquicia ?? undefined,
    beneficios: item.coberturas ?? [],
    estado: 'ok',
    esMock: false,
  }))
}
```

### 3. Reiniciar el servidor

```bash
# Ctrl+C para detener, luego:
pnpm dev
```

**El resto del sistema no cambia.** El frontend, la comparación y el mensaje de WhatsApp van a usar los precios reales automáticamente.

---

## Compañías — tabla de integración

> Completar esta tabla a medida que se obtengan los accesos a las APIs reales.

### Mercantil Andina

| Campo | Estado | Valor |
|---|---|---|
| Mock activo | ✅ Sí | `MOCK_MERCANTIL_ANDINA=true` |
| Endpoint | ⏳ PENDIENTE | `MERCANTIL_ANDINA_ENDPOINT=` |
| Usuario | ⏳ PENDIENTE | `MERCANTIL_ANDINA_USUARIO=` |
| Clave | ⏳ PENDIENTE | `MERCANTIL_ANDINA_CLAVE=` |
| Código productor | ⏳ PENDIENTE | `MERCANTIL_ANDINA_CODIGO_PRODUCTOR=` |
| Tipo de auth | ⏳ PENDIENTE | Basic Auth / OAuth2 / API Key |
| Formato request | ⏳ PENDIENTE | JSON / XML / SOAP |
| Campos requeridos | ⏳ PENDIENTE | Completar desde la documentación |
| Contacto técnico | ⏳ PENDIENTE | Nombre / email / teléfono |
| Fecha de alta | ⏳ PENDIENTE | — |

**Notas Mercantil Andina:**
- Consultar con el broker por el acceso al portal de productores
- Preguntar si tienen SDK propio o API REST/SOAP

---

### San Cristóbal

| Campo | Estado | Valor |
|---|---|---|
| Mock activo | ✅ Sí | `MOCK_SAN_CRISTOBAL=true` |
| Endpoint | ⏳ PENDIENTE | `SAN_CRISTOBAL_ENDPOINT=` |
| Usuario | ⏳ PENDIENTE | `SAN_CRISTOBAL_USUARIO=` |
| Clave | ⏳ PENDIENTE | `SAN_CRISTOBAL_CLAVE=` |
| Código productor | ⏳ PENDIENTE | `SAN_CRISTOBAL_CODIGO_PRODUCTOR=` |
| Tipo de auth | ⏳ PENDIENTE | — |
| Formato request | ⏳ PENDIENTE | — |
| Campos requeridos | ⏳ PENDIENTE | — |
| Contacto técnico | ⏳ PENDIENTE | — |

---

### Allianz

| Campo | Estado | Valor |
|---|---|---|
| Mock activo | ✅ Sí | `MOCK_ALLIANZ=true` |
| Endpoint | ⏳ PENDIENTE | `ALLIANZ_ENDPOINT=` |
| Usuario | ⏳ PENDIENTE | `ALLIANZ_USUARIO=` |
| Clave | ⏳ PENDIENTE | `ALLIANZ_CLAVE=` |
| Código productor | ⏳ PENDIENTE | `ALLIANZ_CODIGO_PRODUCTOR=` |
| Tipo de auth | ⏳ PENDIENTE | Verificar si es OAuth2 o API Key |
| Formato request | ⏳ PENDIENTE | — |
| Campos requeridos | ⏳ PENDIENTE | — |
| Contacto técnico | ⏳ PENDIENTE | — |

---

### Federación Patronal

| Campo | Estado | Valor |
|---|---|---|
| Mock activo | ✅ Sí | `MOCK_FEDERACION_PATRONAL=true` |
| Endpoint | ⏳ PENDIENTE | `FEDERACION_PATRONAL_ENDPOINT=` |
| Usuario | ⏳ PENDIENTE | `FEDERACION_PATRONAL_USUARIO=` |
| Clave | ⏳ PENDIENTE | `FEDERACION_PATRONAL_CLAVE=` |
| Código productor | ⏳ PENDIENTE | `FEDERACION_PATRONAL_CODIGO_PRODUCTOR=` |
| Tipo de auth | ⏳ PENDIENTE | Verificar si tienen REST o SOAP |
| Formato request | ⏳ PENDIENTE | — |
| Campos requeridos | ⏳ PENDIENTE | — |
| Contacto técnico | ⏳ PENDIENTE | — |

---

### Infoauto (decodificación de patente y valuación)

| Campo | Estado | Valor |
|---|---|---|
| Mock activo | ✅ Sí | (sin variable — se activa automáticamente si no hay API Key) |
| Endpoint | ⏳ PENDIENTE | `INFOAUTO_ENDPOINT=` |
| API Key | ⏳ PENDIENTE | `INFOAUTO_API_KEY=` |
| Servicio | ⏳ PENDIENTE | https://www.infoauto.com.ar/ |

---

## Estructura del proyecto

```
multicotizador/
├── packages/
│   ├── shared/          # Tipos TypeScript y schemas Zod compartidos
│   ├── server/          # API REST (Fastify) + adaptadores + servicios
│   │   ├── src/
│   │   │   ├── adaptadores/    ← NÚCLEO: un archivo por compañía
│   │   │   ├── servicios/      # CotizadorService, MensajeService, PatenteService
│   │   │   ├── rutas/          # Endpoints REST
│   │   │   ├── config/         # Variables de entorno tipadas
│   │   │   └── db/             # Cliente Prisma singleton
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   └── seed.ts
│   │   └── tests/
│   └── client/          # SPA React + Tailwind
│       └── src/
│           ├── components/
│           ├── hooks/
│           ├── pages/
│           └── services/
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## API REST — endpoints disponibles

### Cotizaciones

```
POST   /api/cotizar              → cotiza en todas las compañías activas
GET    /api/cotizaciones          → listado paginado de cotizaciones guardadas
GET    /api/cotizaciones/:id      → detalle con todos los resultados
GET    /api/patente/:patente      → decodifica patente → marca/modelo/año
```

#### POST /api/cotizar — body de ejemplo

```json
{
  "nombre": "Juan",
  "apellido": "Pérez",
  "dni": "28456789",
  "fechaNacimiento": "1985-03-15",
  "telefono": "+54 9 11 1234-5678",
  "localidad": "Buenos Aires",
  "codigoPostal": "1425",
  "patente": "AB123CD",
  "marca": "Toyota",
  "modelo": "Corolla",
  "anio": 2021,
  "uso": "particular",
  "coberturas": ["RC", "TC", "TR_FRANQUICIA"]
}
```

### Clientes

```
GET    /api/clientes              → buscar clientes (?q=término)
GET    /api/clientes/:id          → detalle con historial de cotizaciones
POST   /api/clientes              → crear cliente
PATCH  /api/clientes/:id          → actualizar datos
```

### Aseguradoras

```
GET    /api/aseguradoras          → lista con estado (activa, usarMock)
PATCH  /api/aseguradoras/:id      → toggle activa / usarMock
```

---

## Seguridad y datos personales

### Ley 25.326 — Protección de Datos Personales (Argentina)

Este sistema procesa datos personales sensibles (DNI, fecha de nacimiento, datos de contacto). Obligaciones mínimas:

- **Base de legitimación:** obtener consentimiento del titular antes de cargar sus datos al sistema.
- **Informar al titular:** indicar para qué se usan los datos y durante cuánto tiempo se conservan.
- **Derecho de acceso y supresión:** el titular puede pedir ver o eliminar sus datos (arts. 14 y 16).
- **Registro ante la AAIP:** si el sistema crece, considerar inscribir la base de datos ante la Agencia de Acceso a la Información Pública.
- **No compartir datos** con terceros sin consentimiento explícito.

### Credenciales de las APIs

- Las credenciales **nunca** van en el código fuente — solo en `.env` (que está en `.gitignore`).
- El `.env.example` es el único archivo de credenciales que se commitea, y tiene todos los campos vacíos.
- Las credenciales en la base de datos (tabla `Aseguradora`) se almacenarán encriptadas en la Fase 2.

### Validación de inputs

- Todos los inputs del formulario se validan con Zod tanto en el cliente como en el servidor.
- El servidor nunca confía en los datos del cliente: valida independientemente antes de procesar.

---

## Hoja de ruta

### Fase 1 — MVP ✅ (este release)
- Formulario de cotización con todos los campos
- Decodificador de patente (mock + punto de integración para Infoauto)
- Cotización paralela en 4 compañías con timeout y manejo de errores
- Comparación ordenada por precio, mejor precio resaltado
- Generador de mensaje WhatsApp listo para copiar
- Guardado de cada cotización en base de datos
- 4 adaptadores con mock + estructura lista para API real

### Fase 2 — Gestión (próxima)
- [ ] Login de asesores con roles (admin / vendedor)
- [ ] Historial y búsqueda de cotizaciones y clientes
- [ ] Panel para activar/desactivar compañías y cargar credenciales de APIs reales
- [ ] Encriptación de credenciales en base de datos
- [ ] Exportar cotización a PDF con logo y datos de la oficina

### Fase 3 — Automatización (más adelante)
- [ ] Emisión de pólizas vía API (cuando las compañías lo soporten)
- [ ] Renovaciones automáticas y alertas de vencimiento
- [ ] Métricas: tasa de cierre por compañía, cotizaciones por vendedor, conversión

---

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Levanta servidor y cliente en paralelo |
| `pnpm build` | Compila todo para producción |
| `pnpm test` | Corre los tests del servidor |
| `pnpm db:migrate` | Aplica migraciones pendientes |
| `pnpm db:seed` | Carga datos iniciales |
| `pnpm db:studio` | Abre Prisma Studio (explorador visual de la DB) |
| `pnpm db:reset` | Borra y recrea toda la base (¡destructivo!) |
