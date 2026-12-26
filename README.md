# Vertex-POS — Sistema web de punto de venta e inventario multi-sucursal

Sistema web diseñado para reemplazar planillas manuales en comercios minoristas de tecnología con múltiples sucursales, centralizando el control de inventario, la venta bimonetaria y la reportería operativa en una base de datos relacional.

## Problema y solución
Gestionar stock mixto, cotizaciones cambiantes y tomas en parte de pago desde hojas de cálculo genera desfasajes de inventario y demoras al cerrar caja. **Vertex-POS** unifica sucursales, usuarios, productos y ventas en una aplicación web con validación de datos y despliegue desacoplado.

## Funcionalidades principales
- Gestión comercial **multi-sucursal** con control de usuarios por local.
- Administración de **inventario mixto** y trazabilidad de movimientos.
- Registro de **ventas con cotización bimonetaria** y ajustes de venta.
- Soporte para operaciones con método de pago **Trade-In** (toma de equipos en parte de pago).
- **Exportación de reportes a Excel** para control y cierre administrativo.
- Activación y ocultamiento de módulos mediante ***feature flags*** en el frontend sin alterar el esquema de la base de datos.

## Modelo de datos principal
Entidades gestionadas con **Prisma** sobre **PostgreSQL**:
- `Shop` — sucursales registradas.
- `UserShop` — relación y permisos de usuarios por sucursal.
- `Product` — catálogo y stock.
- `Sale` — ventas registradas y método de pago.
- `ExchangeRate` — cotizaciones para operación bimonetaria.
- `SaleAdjustment` — ajustes posteriores sobre ventas.

## Arquitectura y stack
- **Frontend:** React / Next.js desplegado en **Netlify** (con *feature flags* para configuración modular).
- **Backend:** Node.js con validación de esquemas mediante **Zod**, desplegado en **Render**.
- **Base de datos y ORM:** **PostgreSQL** alojado en **Neon** con **Prisma**.
- **Entorno y tooling:** JavaScript, Vite / Turbopack, Git y GitHub.

## Puesta en marcha local
1. Instalar dependencias en los proyectos de backend y frontend:
   ```bash
   npm install
   ```
2. Configurar las variables de entorno en `.env` (sin subir claves reales al repositorio):
   - `DATABASE_URL`: cadena de conexión a una instancia de PostgreSQL (local o Neon).
   - URL base de la API del backend para el entorno de frontend.
3. Aplicar el esquema de Prisma sobre la base de datos de prueba:
   ```bash
   npx prisma generate
   npx prisma db push
   ```
4. Ejecutar los servidores de desarrollo según los scripts definidos en `package.json`.

## Seguridad y datos de demostración
Este repositorio documenta únicamente estructura y configuración sin credenciales reales, cadenas de conexión ni registros comerciales. Para pruebas locales o demos se recomienda utilizar exclusivamente datos ficticios.

## Contacto
Desarrollado por **Santiago Lacourrege** — [github.com/SantiLacu](https://github.com/SantiLacu)
