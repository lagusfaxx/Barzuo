# BARZUO — Sitio web + panel de contenidos

Sitio público del restobar BARZUO, con un panel para que el bar cargue su
cartelera, su carta y sus fotos sin tocar código ni depender de nadie.

Todo lo que se ve en la web sale de la base de datos: no hay contenido
hardcodeado.

---

## Qué incluye

**Sitio público**
Portada encabezada por el próximo show y su flyer, cartelera con calendario
mensual navegable, ficha de cada evento, carta completa con buscador y
navegación por categorías, galería con lightbox y sección de ubicación con
mapa de Mapbox.

**Panel de contenidos**
Estado de lo publicado, y ABM completo de:

- **Cartelera** — crear shows, subir el flyer, publicar/despublicar, destacar,
  marcar agotado, cover y link de entradas.
- **Carta** — categorías y productos, precios, fotos, disponibilidad, orden y
  qué se muestra en la web.
- **Galería** — subir y ordenar las fotos de la home.
- **Portada** — reemplazar el banner de fondo del inicio.
- **Usuarios** y **configuración** del sitio (dirección, horarios, redes, mapa).

---

## Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js 15 (App Router, React 19, TypeScript) |
| Base de datos | PostgreSQL 16 + Prisma ORM |
| Estilos | Tailwind CSS, tipografías autoalojadas |
| Mapa | Mapbox GL JS (estilo oscuro), cargado bajo demanda |
| Animación | Framer Motion |
| Datos en cliente | SWR |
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
npm run db:seed               # contenido de ejemplo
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
| `npm run dev` | Desarrollo con recarga |
| `npm run build` | Genera el cliente Prisma y compila Next |
| `npm run start` | Producción |
| `npm run typecheck` | Verificación de tipos |
| `npm run db:migrate` | Aplica migraciones |
| `npm run db:seed` | Carga el contenido inicial |
| `npm run db:studio` | Explorador de la base |

---

## Accesos

El seed crea el administrador con `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`, y
—si `SEED_DEMO_DATA` no es `false`— un editor de ejemplo.
**Cambiá la contraseña del editor o eliminá el usuario antes de abrir el sitio.**

| Rol | Acceso |
|---|---|
| **Administrador** | Todo: contenidos, usuarios y configuración del sitio |
| **Editor** | Cartelera, carta y galería. No gestiona usuarios ni configuración |

Usuario de demostración: `editor@barzuo.uy` · `Barzuo2024!`

El seed también carga 7 categorías con 34 productos, 9 eventos y 6 fotos, con
arte provisorio para que el sitio no arranque vacío.

---

## Mapa de rutas

**Público** — `/` · `/eventos` · `/eventos/[slug]` · `/menu`
**Acceso** — `/login`
**Panel** — `/admin` · `/admin/eventos` · `/admin/menu` · `/admin/galeria` ·
`/admin/usuarios` · `/admin/ajustes`

---

## Modelo de datos

```
User ──< Session
User ──< AuditLog

Event >── EventCategory
MenuProduct >── MenuCategory
GalleryImage
SiteSetting
```

Decisiones relevantes:

- El contenido publicado y el borrador conviven: un evento en `DRAFT` no se ve
  en la web, y el editor puede prepararlo con anticipación.
- Los productos tienen `available` (sin stock hoy) separado de `publicVisible`
  (mostrarlo o no en la carta): son dos decisiones distintas.
- Los textos del sitio viven en `SiteSetting`, así que dirección, horarios,
  redes y banner se cambian desde el panel sin redesplegar.

---

## Imágenes

Los flyers, las fotos de producto y la galería se suben desde el panel y se
guardan en el volumen persistente que indica `UPLOAD_DIR`. Se validan tipo y
tamaño (máx. 6 MB), el nombre del archivo lo genera el servidor y la ruta se
sanea al servirlo.

El arte que trae el seed es **provisorio**: SVG generados (`scripts/generate-demo-art.mjs`),
oscuros y sin color chillón, pensados para que se note que son un marcador de
posición hasta que el bar cargue su material real.

---

## Seguridad

- Contraseñas con bcrypt (coste 12) y comparación de tiempo constante en login.
- Limitador de intentos: 10 fallos por IP cada 5 minutos.
- Sesión en JWT firmado (HS256) dentro de cookie `httpOnly`, `sameSite=lax` y
  `secure` en producción; cada sesión existe en base y puede revocarse.
- Cambiar contraseña, rol o bloquear un usuario cierra sus sesiones abiertas.
- Autorización por permisos en middleware, layout del panel y cada endpoint.
- Validación con Zod en cliente y servidor; los errores vuelven por campo.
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
scripts/         generador del arte provisorio (SVG autocontenidos)
src/
  app/
    (public)/    sitio público
    admin/       panel de contenidos
    api/         endpoints REST
  components/    UI compartida, marca, público, admin
  lib/           base, auth, permisos, validación, configuración del sitio
  middleware.ts  primera barrera de autorización
```
