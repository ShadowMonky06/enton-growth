# Enton Growth — Dashboard de Analítica de Venta Digital y Pauta

Monorepo Multi-Tenant 100% nativo en **Cloudflare** (Pages + Workers + Hono + Cloudflare D1 + Cron Triggers).

## Estructura del Monorepo

- `apps/web`: Frontend en React 18 + TypeScript + Vite + Tailwind CSS + Recharts + Lucide React (**Cloudflare Pages**).
- `apps/api`: Backend en **Cloudflare Workers + Hono + TypeScript + Zod + D1** (`enton-growth-db`), con migraciones SQL, seeds, Cron Trigger de conciliación diaria (`0 6 * * *` UTC) y tests unitarios Vitest.
- `docs/obsidian`: Documentación viva de arquitectura, modelo de datos, reglas del motor y API.

## Desarrollo Local (PowerShell)

### 1. Backend Workers + D1 Local (`http://localhost:8787`)
```powershell
cd d:\Marketing\apps\api
npm install
npm run db:migrate:local
npm run db:seed:local
npm run test
npm run dev
```

### 2. Frontend React + Vite (`http://localhost:5173`)
```powershell
cd d:\Marketing\apps\web
npm install
npm run dev
```
Cuando ambos servidores están corriendo, el indicador de la barra superior muestra **`API en vivo`** y guarda cambios reales en D1; si apagas el Worker, cae de forma controlada a **`Modo Demo`**.

## Deploy a Producción en Cloudflare

1. **Aplicar migraciones a D1 remoto (`enton-growth-db`):**
```powershell
cd d:\Marketing\apps\api
npm run db:migrate:remote
```
2. **Configurar secreto JWT en Cloudflare Workers y desplegar API:**
```powershell
cd d:\Marketing\apps\api
npx wrangler secret put JWT_SECRET
npx wrangler deploy
```
3. **Desplegar Frontend en Cloudflare Pages (`enton.monniagency.com`):**
   - Directorio raíz: `apps/web`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Dominio personalizado en Pages: `enton.monniagency.com`
   - Variable de entorno (ya preconfigurada en `.env.production`): `VITE_API_URL=https://api-enton.monniagency.com`
   - El API Worker se publica automáticamente en `https://api-enton.monniagency.com` vía `routes` en `apps/api/wrangler.jsonc`.
