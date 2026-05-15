# Nuvora CRM

Nuvora es el aplicativo interno CRM para el flujo comercial y operativo de Hacienda La Julieta, desarrollado por Provexpress.

El producto real de este repositorio es Nuvora para una hacienda de eventos: conserva la logica especializada de eventos, reservas tentativas, cotizaciones descargables, alimentos para chef, compras, alistamiento, cronograma y cierre operativo.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS
- Componentes estilo shadcn/ui
- Framer Motion
- Lucide React
- Prisma ORM
- PostgreSQL en Azure Database for PostgreSQL o Neon para entorno local/demo
- date-fns
- zod
- react-hook-form
- @dnd-kit

## Instalacion

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Abre `http://localhost:3000/login`.

## Variables De Entorno

El proyecto usa PostgreSQL por medio de:

```bash
DATABASE_URL="postgresql://..."
```

La URL real queda en `.env` y no se publica.

## Despliegue En Azure

El proyecto queda preparado para Azure con:

- `Dockerfile` para Azure App Service for Containers o Azure Container Apps.
- `output: "standalone"` en Next.js.
- Guia en `docs/AZURE_DEPLOYMENT.md`.

Para produccion se recomienda:

- Azure Database for PostgreSQL Flexible Server.
- Azure Container Registry.
- Azure App Service for Containers.
- `DATABASE_URL` configurado en App Settings.
- Migraciones con `npx prisma migrate deploy` antes de publicar version.

## Usuarios Iniciales

El seed crea:

- Admin Provexpress.
- Comercial Hacienda.
- Operativo Hacienda.

Las credenciales se entregan por canal interno autorizado.

## Flujo Principal

Lead nuevo -> pipeline comercial -> seguimiento -> cotizacion -> reserva tentativa -> cotizacion aceptada -> operacion -> alimentos/chef -> compras -> cronograma -> cierre.

## Modulos

- Dashboard.
- Leads / clientes.
- Pipeline comercial.
- Agenda / reservas tentativas.
- Cotizaciones y PDF.
- Catalogo de servicios.
- Financiero.
- Reportes.
- Alistamiento.
- Operacion.
- Usuarios.
- Configuracion.

## Alcance

Incluye el flujo vertical de eventos de Hacienda La Julieta. No incluye pagos, sitio web publico, SEO, WhatsApp API, Dynamics, firma digital ni envio real de correo.
