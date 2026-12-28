# Pulso Content Studio — Fábrica de Contenido ($0/mes, sin tarjeta)

Automatización de **agentes y subagentes** con **HyperFrames**, **Oficina Virtual Pixel-Art** (responsive para iPhone) y publicación multi-red (**YouTube Shorts + Instagram Reels automáticos + TikTok borrador gratis**) usando **Cloud Firestore (plan Spark gratis) + GitHub Actions + GitHub Releases + GitHub Pages**.

## Stack $0/mes (cero tarjeta de crédito)
- **Motor & Cron:** GitHub Actions (`2.000 min/mes` gratis en repo privado; ~`450 min/mes` para 3–5 videos/día).
- **Base de datos en tiempo real:** **Cloud Firestore** (plan Spark gratis, sin tarjeta) con `onSnapshot`.
- **Storage temporal MP4 (para Instagram Reels y preview):** **GitHub Releases** en el repo público auxiliar [`leomc0208/pulso-temp-media`](https://github.com/leomc0208/pulso-temp-media) — se borran automáticamente apenas se publican.
- **Oficina Virtual Pixel-Art:** Vite + React + Canvas 2D desplegada gratis en GitHub Pages.
- **Alertas & copias al celular:** Bot de Telegram (gratis).

## Estructura
```text
├── office/                      # Oficina Virtual Pixel-Art (React + Vite + Canvas 2D + Firestore)
├── pipeline/                    # Agentes Node 22 + firebase-admin
│   ├── config.mjs               # Pilares editoriales (50% Pulso, 30% Build in Public, 20% Dev)
│   ├── firebase.mjs             # Helper SOLO Cloud Firestore (auto-seed de los 6 agentes)
│   ├── media-github.mjs         # Subida/borrado automático de MP4 en GitHub Releases
│   ├── generate-script.mjs      # Investigador + Guionista (Gemini Free Tier o plantillas)
│   ├── render-video.mjs         # HyperFrames 9:16 + subida temporal + aviso Telegram
│   └── publish.mjs              # YT Data API v3 + IG Graph API + TikTok Inbox + limpieza
├── video-templates/
│   └── pulso-vertical/          # Plantilla HyperFrames 1080×1920 con safe areas
├── firebase/
│   └── firestore.rules          # Reglas de seguridad Firestore
└── .github/workflows/           # deploy-office, generate-content, publish-content
```

## Puesta en marcha (paso a paso)

### 1. Probar la Oficina Virtual ahora mismo (Modo Demo)
```bash
cd office
npm install
npm run dev
```
Funciona inmediatamente sin configurar nada. Cuando agregues las variables `VITE_FIREBASE_*`, cambiará sola a **Firebase Live**.

### 2. Configurar Firebase (solo Cloud Firestore, plan Spark gratis)
1. Puedes usar un proyecto nuevo de Firebase (recomendado para no mezclar con datos de clientes de `Pulso-POS`) o el mismo.
2. Activa **Cloud Firestore** (NO necesitas activar Firebase Storage) y copia las reglas de [`firebase/firestore.rules`](firebase/firestore.rules).
3. En **Project Settings → Service Accounts**, genera una clave JSON privada (`FIREBASE_SERVICE_ACCOUNT_JSON`).
4. En **Project Settings → General**, registra una **Web App** y copia su `firebaseConfig`.
*(Los 6 agentes se crean solos en Firestore en la primera ejecución.)*

### 3. Crear token para GitHub Releases (`MEDIA_GITHUB_TOKEN`)
1. En GitHub → **Settings → Developer settings → Fine-grained tokens → Generate new token**.
2. Dale acceso **solo** al repo `leomc0208/pulso-temp-media`.
3. Permiso: **Contents → Read and write**.
4. Guárdalo como Secret `MEDIA_GITHUB_TOKEN` en `pulso-content-studio`.

### 4. Cargar Secrets en `pulso-content-studio`
En **Settings → Secrets and variables → Actions**:
- `FIREBASE_SERVICE_ACCOUNT_JSON` (JSON completo de la cuenta de servicio).
- `MEDIA_GITHUB_TOKEN` (PAT del paso 3).
- `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_APP_ID`.
- `GEMINI_API_KEY` *(opcional, gratis)* para guiones nuevos con IA.
- `TELEGRAM_BOT_TOKEN` y `TELEGRAM_CHAT_ID` *(opcional)* para avisos al celular.
- Publicación: `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`, `IG_USER_ID`, `IG_ACCESS_TOKEN`, `TIKTOK_ACCESS_TOKEN`.

### 5. Activar GitHub Pages
En **Settings → Pages → Source**, elige **GitHub Actions**. Cada push a `main` en `office/` publicará tu Oficina Virtual accesible desde tu iPhone.
