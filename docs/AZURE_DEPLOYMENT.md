# Despliegue en Azure - Nuvora CRM

## Arquitectura recomendada

- Aplicacion: Azure App Service for Containers o Azure Container Apps.
- Base de datos: Azure Database for PostgreSQL Flexible Server.
- Registro de imagen: Azure Container Registry.
- Variables: App Settings de Azure, nunca en el repositorio.

## Variables necesarias

```env
DATABASE_URL="postgresql://USER:PASSWORD@SERVER.postgres.database.azure.com:5432/hacienda_crm?sslmode=require"
NODE_ENV="production"
```

## Pasos de base de datos

1. Crear Azure Database for PostgreSQL Flexible Server.
2. Crear la base `hacienda_crm`.
3. Habilitar acceso desde servicios de Azure o configurar red privada/VNet.
4. Configurar `DATABASE_URL` con `sslmode=require`.
5. Ejecutar migraciones:

```bash
npx prisma migrate deploy
```

6. Cargar datos iniciales si aplica:

```bash
npx prisma db seed
```

## Opcion A: Azure App Service con Docker

1. Crear Azure Container Registry.
2. Construir imagen:

```bash
docker build -t hacienda-crm:latest .
```

3. Publicar la imagen en ACR.
4. Crear Web App for Containers.
5. Configurar puerto:

```txt
WEBSITES_PORT=3000
```

6. Configurar `DATABASE_URL` en App Settings.
7. Reiniciar la aplicacion.

## Opcion B: Azure App Service Node.js

Build command:

```bash
npm ci && npx prisma generate && npm run build
```

Startup command:

```bash
npm run start
```

Antes de iniciar produccion, ejecutar:

```bash
npx prisma migrate deploy
```

## Validacion

```bash
npm run build
npx prisma migrate deploy
npm run start
```

Luego validar:

- `/login`
- `/dashboard`
- Crear lead
- Crear oportunidad
- Mover pipeline
- Crear cotizacion y abrir PDF
- Enviar cotizacion a operacion
- Revisar alistamiento, agenda y operacion

## Nota operativa

Para produccion, no usar la base Neon de prueba. Azure debe tener su propio PostgreSQL, backups, firewall y credenciales separadas.
