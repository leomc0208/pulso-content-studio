# Pulso Content Studio — Fábrica de Contenido ($0/mes)

Automatización de **agentes y subagentes** con **HyperFrames**, **Oficina Virtual Pixel-Art** (responsive para iPhone) y publicación multi-red (**YouTube Shorts + Instagram Reels automáticos + TikTok borrador gratis**) corriendo **100% gratis sin VPS ni tarjeta de crédito**.

## Stack $0/mes
- **Motor & Cron:** GitHub Actions (`2.000 min/mes` gratis en repo privado; ~`450 min/mes` para 3–5 videos/día).
- **Base de datos & Storage temporal:** Supabase Free (`500 MB` Postgres + `1 GB` Storage HTTPS + Realtime, sin tarjeta).
- **Oficina Virtual Pixel-Art:** Vite + React + Canvas 2D desplegada gratis en GitHub Pages.
- **Alertas & copias al celular:** Bot de Telegram (gratis).

## Estructura
```text
├── office/                      # Oficina Virtual Pixel-Art (React + Vite + Canvas 2D)
├── pipeline/                    # Agentes Node 22 (sin dependencias externas)
│   ├── config.mjs               # Pilares editoriales (50% Pulso, 30% Build in Public, 20% Dev)
│   ├── supabase.mjs             # Cliente REST/Storage de Supabase
│   ├── generate-script.mjs      # Investigador + Guionista (Gemini Free Tier o plantillas)
│   ├── render-video.mjs         # HyperFrames 9:16 + subida temporal + aviso Telegram
│   └── publish.mjs              # YT Data API v3 + IG Graph API + TikTok Inbox + limpieza
├── video-templates/
│   └── pulso-vertical/          # Plantilla HyperFrames 1080×1920 con safe areas
├── supabase/
│   └── schema.sql               # Tablas, Realtime, bucket renders y RLS
└── .github/workflows/           # deploy-office, generate-content, publish-content
```

## Puesta en marcha (paso a paso)

### 1. Probar la Oficina Virtual ahora mismo (Modo Demo)
```bash
cd office
npm install
npm run dev
```
Funciona inmediatamente sin configurar nada. Cuando agregues Supabase, cambiará sola a **Supabase Live**.

### 2. Configurar Supabase (gratis, sin tarjeta)
1. Crea un proyecto en Supabase Free.
2. En **SQL Editor**, pega y ejecuta todo el contenido de [`supabase/schema.sql`](supabase/schema.sql).
3. Copia tus credenciales en **Settings → API**: `URL`, `anon key` y `service_role key`.

### 3. Cargar Secrets en GitHub
En **Settings → Secrets and variables → Actions**, añade:
- `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` (para los workflows).
- `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (para la Oficina Virtual en GitHub Pages).
- `GEMINI_API_KEY` *(opcional, gratis)* para que el Guionista genere ideas nuevas con IA.
- `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID` *(opcional)* para avisos al celular.
- Publicación: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `IG_USER_ID`, `IG_ACCESS_TOKEN`, `TIKTOK_ACCESS_TOKEN`.

### 4. Activar GitHub Pages
En **Settings → Pages → Source**, elige **GitHub Actions**. Cada push a `main` en `office/` publicará tu Oficina Virtual accesible desde tu iPhone.
