# Despliegue de BARZUO en Coolify

Guía completa, desde cero, para poner el sistema en producción.

BARZUO se despliega como **dos recursos**: una base PostgreSQL y la aplicación.
La aplicación es un único contenedor que sirve la web pública, el panel, el POS
y las comandas, y que expone WebSockets en el mismo puerto HTTP.

---

## 0. Requisitos

- Una instancia de Coolify funcionando y un servidor conectado.
- Un dominio apuntando al servidor (por ejemplo `barzuo.uy`).
- El repositorio Git de este proyecto accesible desde Coolify.

---

## 1. Crear la base de datos

1. En tu proyecto de Coolify → **+ New** → **Database** → **PostgreSQL** (16).
2. Nombre sugerido: `barzuo-db`.
3. Coolify genera usuario, contraseña y base. Anotá los tres valores.
4. En la pestaña **Storages**, verificá que el volumen de datos esté
   persistido (Coolify lo crea por defecto). **Sin esto se pierden los datos en
   cada despliegue.**
5. Desplegá la base y esperá a que quede en estado *Running*.
6. Copiá la **Postgres URL interna** que muestra Coolify. Tiene esta forma:

   ```
   postgresql://barzuo:LA_PASSWORD@barzuo-db:5432/barzuo
   ```

   Usá siempre la URL **interna** (nombre del servicio, no la IP pública): la
   aplicación y la base se comunican por la red interna de Coolify.

---

## 2. Crear la aplicación

1. **+ New** → **Application** → **Public Repository** (o Git privado, si lo es).
2. Repositorio: el de este proyecto. Branch: `main` (o la que uses).
3. **Build Pack: Dockerfile**. Coolify detecta el `Dockerfile` de la raíz.
4. **Port**: `3000`.
5. Guardá sin desplegar todavía: primero hay que cargar las variables.

### Si preferís desplegar con Docker Compose

También podés elegir **Docker Compose** como build pack y usar el
`docker-compose.yml` incluido: levanta la app y la base juntas. En ese caso
saltá el paso 1 y definí `POSTGRES_PASSWORD` entre las variables de entorno.
La opción de dos recursos separados (base + app) es la recomendada, porque
Coolify gestiona los backups de la base por su cuenta.

---

## 3. Variables de entorno

En la aplicación → pestaña **Environment Variables**:

| Variable | Valor | Obligatoria |
|---|---|---|
| `DATABASE_URL` | La URL interna del paso 1, agregándole `?schema=public` | Sí |
| `AUTH_SECRET` | Cadena aleatoria de 32+ caracteres. Generala con `openssl rand -base64 48` | Sí |
| `NEXT_PUBLIC_SITE_URL` | `https://tu-dominio` | Sí |
| `UPLOAD_DIR` | `/app/data/uploads` | Sí |
| `PORT` | `3000` | Recomendada |
| `RUN_SEED` | `true` sólo para el primer despliegue, después `false` | Primera vez |
| `SEED_ADMIN_EMAIL` | Email del administrador inicial | Con `RUN_SEED` |
| `SEED_ADMIN_PASSWORD` | Contraseña del administrador inicial | Con `RUN_SEED` |
| `SEED_DEMO_DATA` | `true` carga carta/eventos/mesas de ejemplo; `false` arranca limpio | No |
| `MAPBOX_TOKEN` | Token **público** de Mapbox (`pk.…`) para el mapa de la web | No |

> `AUTH_SECRET` firma las sesiones. Si cambia, todas las sesiones abiertas se
> invalidan. Nunca lo pongas en el repositorio.

> `NEXT_PUBLIC_SITE_URL` se usa en metadatos y Open Graph, y se compila dentro
> del bundle: si lo cambiás, hay que reconstruir la aplicación.

### Mapa (Mapbox)

El mapa de la sección "Dónde estamos" usa Mapbox GL con el estilo oscuro
`dark-v11`. Para activarlo:

1. Creá una cuenta gratuita en [mapbox.com](https://account.mapbox.com) y copiá
   tu **token público** (empieza con `pk.`).
2. En el panel de Mapbox, restringilo a tu dominio (*URL restrictions*): al ser
   público viaja al navegador, y la restricción evita que lo usen desde otro
   sitio.
3. Cargalo de una de estas dos formas:
   - como variable `MAPBOX_TOKEN` en Coolify, o
   - desde el propio panel de BARZUO, en **Configuración → Token público de
     Mapbox** (no requiere redesplegar; tiene prioridad sobre la variable).

El token se lee **en el servidor** y se envía a la página como dato, no se
compila dentro del bundle: cambiarlo no obliga a reconstruir la imagen.

> Nunca uses un token secreto (`sk.`). La aplicación los detecta, los ignora y
> deja constancia en los logs.

Sin token el sitio funciona igual: la sección muestra una tarjeta con la
dirección y el botón "Cómo llegar", y ni siquiera descarga la librería del
mapa.

---

## 4. Volumen persistente para las imágenes

Las imágenes que se suben desde el CMS (afiches, fotos de productos, galería)
se guardan en disco. Sin volumen, se pierden en cada despliegue.

En la aplicación → **Storages** → **+ Add**:

- **Name**: `barzuo-uploads`
- **Mount Path**: `/app/data/uploads`
- Tipo: *Volume*

Debe coincidir con `UPLOAD_DIR`.

---

## 5. Dominio, HTTPS y WebSockets

1. En **General** → **Domains**, poné `https://tu-dominio`.
2. Coolify emite el certificado con Let's Encrypt automáticamente.
3. **No hace falta ninguna configuración extra de WebSockets**: Socket.IO
   comparte el puerto 3000 con el HTTP, y el proxy de Coolify (Traefik) hace el
   *upgrade* de la conexión por sí solo. La aplicación además arranca en modo
   *polling* y sube a WebSocket cuando puede, así que sigue funcionando incluso
   detrás de proxies restrictivos.

---

## 6. Health check

La aplicación expone `GET /api/health`, que además de responder verifica la
conexión con PostgreSQL:

```json
{ "status": "ok", "db": "up", "at": "2026-01-01T00:00:00.000Z" }
```

Devuelve `503` si la base no responde. El `Dockerfile` ya define un
`HEALTHCHECK` con este endpoint. Si preferís configurarlo en Coolify:

- **Health Check Path**: `/api/health`
- **Port**: `3000`
- **Interval**: 30 s · **Timeout**: 5 s · **Retries**: 3 · **Start period**: 180 s

> El *start period* es generoso a propósito: en el primer arranque el
> contenedor aplica migraciones y, si `RUN_SEED=true`, carga los datos
> iniciales. Con una ventana corta el orquestador marca el despliegue como
> fallido antes de que la aplicación llegue a responder.

---

## 7. Desplegar

Pulsá **Deploy**. En el primer arranque el contenedor:

1. Verifica `DATABASE_URL` y `AUTH_SECRET` (falla rápido y con un mensaje claro
   si falta alguno).
2. Espera a que PostgreSQL acepte conexiones.
3. Aplica las migraciones con `prisma migrate deploy`.
4. Ejecuta el seed si `RUN_SEED=true`.
5. Levanta Next.js + Socket.IO.

En los logs deberías ver:

```
▲ BARZUO listo en http://0.0.0.0:3000 (producción)
  Tiempo real: Socket.IO en path /api/realtime
```

### Después del primer despliegue

1. Entrá a `https://tu-dominio/login` con el usuario administrador.
2. Cambiá las contraseñas de los usuarios de demostración (o eliminalos) desde
   **Usuarios**.
3. Poné `RUN_SEED=false` en las variables de entorno.
4. Ajustá dirección, horarios, teléfono y redes en **Configuración**.

---

## 8. Comandos de build y arranque

Ya vienen definidos en el `Dockerfile`, no hay que configurarlos a mano:

| Etapa | Comando |
|---|---|
| Instalación | `npm ci` |
| Build | `prisma generate && next build` |
| Migraciones | `prisma migrate deploy` (en el entrypoint) |
| Arranque | `npm run start` → `tsx server.ts` |

---

## 9. Actualizaciones

Cada push a la rama configurada dispara un nuevo build si tenés el webhook
activado. Las migraciones nuevas se aplican solas al arrancar. Los datos y las
imágenes subidas quedan intactos porque viven en volúmenes.

---

## 10. Copias de seguridad

- **Base de datos**: Coolify ofrece backups programados en el recurso de
  PostgreSQL (pestaña **Backups**). Activalos.
- **Imágenes**: respaldá el volumen `barzuo-uploads`.

---

## Resolución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| El contenedor se cierra al arrancar | Falta `AUTH_SECRET` o es corto | Generá uno con `openssl rand -base64 48` |
| `Can't reach database server` | `DATABASE_URL` apunta a la IP pública o el host es incorrecto | Usá la URL interna con el nombre del servicio |
| Las imágenes desaparecen al desplegar | Falta el volumen | Montá `/app/data/uploads` (paso 4) |
| El indicador dice "Sin conexión" en POS/KDS | El proxy corta el upgrade | Verificá que el dominio esté bien configurado; la app igual funciona por polling |
| El health check falla en el primer despliegue | Migraciones y seed todavía en curso | El *start period* ya es de 180 s; si aún así falla, revisá los logs del contenedor |
| Cambié `NEXT_PUBLIC_SITE_URL` y no se refleja | Es una variable de build | Redesplegá con build limpio |
| Nadie puede entrar tras un despliegue | Cambió `AUTH_SECRET` | Todas las sesiones se invalidan: volvé a iniciar sesión |
