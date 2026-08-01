#!/bin/sh
# Arranque del contenedor de BARZUO:
#   1. valida la configuración mínima
#   2. aplica las migraciones pendientes
#   3. opcionalmente carga el seed
#   4. levanta el servidor (Next + Socket.IO)
set -e

echo "▲ BARZUO — iniciando contenedor"

if [ -z "$DATABASE_URL" ]; then
  echo "ERROR: falta la variable DATABASE_URL" >&2
  exit 1
fi

if [ -z "$AUTH_SECRET" ] || [ ${#AUTH_SECRET} -lt 32 ]; then
  echo "ERROR: AUTH_SECRET no está definida o tiene menos de 32 caracteres." >&2
  echo "       Generala con: openssl rand -base64 48" >&2
  exit 1
fi

# Espera a que Postgres acepte conexiones (útil en el primer arranque de Coolify,
# cuando la app puede levantar antes que la base).
echo "· Esperando a la base de datos…"
i=0
until npx prisma migrate status >/dev/null 2>&1 || [ $i -ge 30 ]; do
  i=$((i + 1))
  sleep 2
done

echo "· Aplicando migraciones"
npx prisma migrate deploy

# RUN_SEED=true carga los datos iniciales. Es idempotente, pero conviene
# desactivarlo una vez que el sistema está en uso.
if [ "$RUN_SEED" = "true" ]; then
  echo "· Ejecutando seed"
  npx prisma db seed || echo "  (el seed falló o ya estaba aplicado; se continúa)"
fi

echo "· Arrancando aplicación"
exec "$@"
