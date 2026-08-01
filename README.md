# BARZUO — Web pública + CMS + POS

Sistema completo para el restobar BARZUO: sitio público con cartelera y carta,
panel de gestión, punto de venta para el salón y pantallas de comandas para
cocina y barra, todo comunicado en tiempo real.

No es un prototipo: cada acción de la interfaz está conectada al backend y a la
base de datos.

---

## Qué incluye

**Web pública**
Home con hero, próximos eventos, presentación del bar, carta destacada,
galería con lightbox, ubicación con mapa de Mapbox y footer. Cartelera con calendario
mensual navegable y detalle por evento. Carta completa con buscador y
navegación por categorías. Todo el contenido sale de la base de datos.

**Panel de gestión (CMS)**
Métricas del servicio en vivo, CRUD de eventos (publicar, destacar, afiches),
CRUD de carta (categorías, productos, precios, disponibilidad, orden), gestión
del salón, galería, usuarios con roles y configuración del sitio.

**POS del salón**
Plano de mesas con estado en vivo, apertura de cuentas, carga de productos con
cantidades y notas, envío de comanda con separación automática por estación,
cobro con medio de pago/descuento/propina, reapertura, división de cuentas y
traslado de productos entre cuentas o mesas, con historial de cada cambio.

**Comandas (KDS)**
Una pantalla para cocina y otra para barra, cada una con lo que le corresponde.
Columnas por estado, cronómetro con alerta de demora, marcado de urgencia,
notas destacadas y aviso sonoro al entrar un pedido nuevo.

**Tiempo real**
Socket.IO sobre el mismo puerto HTTP. El camarero envía la comanda y aparece al
instante en cocina y barra; cocina marca listo y el salón se entera sin
refrescar. Las salas están segmentadas por rol.

---

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 15 (App Router, React 19, TypeScript) |
| Servidor | Node 22 con servidor custom (Next + Socket.IO en un proceso) |
| Base de datos | PostgreSQL 16 + Prisma ORM |
| Estilos | Tailwind CSS, tipografías autoalojadas |
| Mapa | Mapbox GL JS (estilo oscuro), cargado bajo demanda |
| Animación | Framer Motion |
| Datos en cliente | SWR + revalidación por eventos de socket |
| Validación | Zod (cliente y servidor) |
| Autenticación | JWT en cookie httpOnly + sesiones revocables, bcrypt |
| Despliegue | Docker · Coolify |

---

## Puesta en marcha local

Requisitos: Node 22+ y PostgreSQL 16 (o Docker).

```bash
npm install
cp .env.example .env          # completá DATABASE_URL, AUTH_SECRET y MAPBOX_TOKEN
npx prisma migrate deploy     # crea el esquema
npm run db:seed               # datos de demostración
npm run dev                   # http://localhost:3000
```

Con Docker:

```bash
cp .env.example .env
docker compose up -d --build
```

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Desarrollo con recarga (Next + Socket.IO) |
| `npm run build` | Genera el cliente Prisma y compila Next |
| `npm run start` | Producción |
| `npm run typecheck` | Verificación de tipos |
| `npm run db:migrate` | Aplica migraciones |
| `npm run db:seed` | Carga datos iniciales |
| `npm run db:studio` | Explorador de la base |

---

## Credenciales de demostración

Las crea el seed cuando `SEED_DEMO_DATA` no es `false`.
**Son sólo para el entorno inicial: cambialas o eliminá los usuarios antes de
abrir el sistema al público.**

| Rol | Email | Contraseña | Acceso |
|---|---|---|---|
| Administrador | el de `SEED_ADMIN_EMAIL` | el de `SEED_ADMIN_PASSWORD` | Todo |
| Encargado | `encargado@barzuo.uy` | `Barzuo2024!` | Panel, contenidos y operación |
| Camarero | `camarero@barzuo.uy` | `Barzuo2024!` | Sólo el POS |
| Camarera | `camarera@barzuo.uy` | `Barzuo2024!` | Sólo el POS |
| Cocina | `cocina@barzuo.uy` | `Barzuo2024!` | Sólo comandas de cocina |
| Barra | `barra@barzuo.uy` | `Barzuo2024!` | Sólo comandas de barra |

El seed también carga 19 mesas en 3 zonas, 7 categorías con 34 productos, 9
eventos y tres cuentas de prueba (una enviada a estaciones, una en borrador y
una cerrada).

---

## Mapa de rutas

**Público** — `/` · `/eventos` · `/eventos/[slug]` · `/menu`
**Acceso** — `/login`
**Panel** — `/admin` · `/admin/eventos` · `/admin/menu` · `/admin/mesas` ·
`/admin/galeria` · `/admin/usuarios` · `/admin/ajustes`
**POS** — `/pos` · `/pos/orden/[id]`
**Comandas** — `/kds/cocina` · `/kds/barra`

---

## Roles y permisos

| | Admin | Encargado | Camarero | Cocina | Barra |
|---|:-:|:-:|:-:|:-:|:-:|
| Panel y reportes | ✓ | ✓ | | | |
| Eventos, carta, mesas, galería | ✓ | ✓ | | | |
| Usuarios y configuración | ✓ | | | | |
| POS del salón | ✓ | ✓ | ✓ | | |
| Descuentos y reapertura | ✓ | ✓ | | | |
| Comandas de cocina | ✓ | ✓ | | ✓ | |
| Comandas de barra | ✓ | ✓ | | | ✓ |

El control se aplica en tres capas: middleware (antes de renderizar), layout
del área (contra la base) y cada endpoint de la API. Las salas de Socket.IO
también están segmentadas por rol.

---

## Modelo de datos

```
User ──< Session
User ──< Order (camarero) ──< OrderItem >── MenuProduct >── MenuCategory
                │                  │
                │                  └──> Ticket (por estación: cocina / barra)
                ├──< OrderEvent  (historial de la cuenta)
                └──> Table >── Zone

Event >── EventCategory     GalleryImage     SiteSetting     AuditLog
```

Decisiones relevantes:

- `OrderItem` guarda **snapshot** de nombre y precio: editar la carta no altera
  el histórico de ventas.
- La **estación** se resuelve por producto y, si no está definida, se hereda de
  la categoría. Es lo que permite separar la comanda automáticamente.
- El estado de la cuenta y el de la mesa se **derivan** de los ítems, no se
  escriben a mano desde la interfaz.
- Los ítems ya enviados no se borran: se anulan y quedan registrados.
- Productos y usuarios con historial se archivan en lugar de eliminarse.

---

## Seguridad

- Contraseñas con bcrypt (coste 12) y comparación de tiempo constante en login.
- Sesión en JWT firmado (HS256) dentro de cookie `httpOnly`, `sameSite=lax` y
  `secure` en producción; además cada sesión existe en base y puede revocarse.
- Cambiar contraseña, rol o bloquear un usuario cierra sus sesiones abiertas.
- Autorización por permisos en middleware, layouts y endpoints.
- Validación con Zod en cliente y servidor; los errores vuelven por campo.
- Subida de imágenes con validación de tipo y tamaño, nombre generado en el
  servidor y ruta saneada al servir.
- Sin secretos en el código: todo por variables de entorno, y la aplicación se
  niega a arrancar si `AUTH_SECRET` falta o es débil.
- El token de Mapbox se resuelve en el servidor; si se configura uno secreto
  (`sk.`) se descarta y se registra el error en lugar de exponerlo.

---

## Despliegue

Guía completa paso a paso: **[docs/DESPLIEGUE-COOLIFY.md](docs/DESPLIEGUE-COOLIFY.md)**

Resumen: crear la base PostgreSQL en Coolify, crear la aplicación con build
pack *Dockerfile*, cargar las variables de entorno, montar el volumen en
`/app/data/uploads`, asignar el dominio y desplegar. Las migraciones se aplican
solas al arrancar y el health check está en `/api/health`.

---

## Estructura

```
prisma/          esquema, migraciones y seed
scripts/         generador del arte de demostración (SVG autocontenidos)
src/
  app/
    (public)/    web pública
    admin/       panel de gestión
    pos/         punto de venta
    kds/         comandas de cocina y barra
    api/         endpoints REST
  components/    UI compartida, marca, público, admin, pos, kds
  hooks/         tiempo real y utilidades de cliente
  lib/           dominio, base, auth, permisos, validación, realtime
  middleware.ts  primera barrera de autorización
server.ts        Next + Socket.IO en un mismo proceso
```
