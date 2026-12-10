# justhome — Home

Frontend del **home / landing** del proyecto (React + TypeScript + Vite).

Este repositorio contiene **solo el home**. La página de **login** se desarrolla
aparte (otro colega) y vive en su propio dominio; aquí únicamente se enlaza a él.

Código base tomado de `trys` (rama `landingpage`, carpeta `frontm`). Los archivos
del login (`LoginApp.tsx`, `login-original.css`, `nginx.login.conf`) se omitieron
a propósito; `App.tsx` conserva los enlaces de redirección al dominio de login
externo a través de `config.ts`.

## Requisitos

- Node.js 18+ y npm

## Ejecutar en local (PowerShell)

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abre la URL que indique Vite.

## Variables de entorno

- `VITE_API_URL` — base del backend (solo relevante si el home consume la API).
- `VITE_APP_MODE` — este repo opera siempre en modo `main` (home).
- `VITE_LOGIN_ORIGIN` / `VITE_APP_ORIGIN` — orígenes para los enlaces cruzados
  entre el home y el dominio de login.

## Verificar

```powershell
npm run build
npm run lint
```

## Estructura

- `src/App.tsx` — aplicación del home.
- `src/config.ts` — modo de app y URLs de enlace al login/app.
- `src/data.ts`, `src/pages.ts`, `src/icons.ts` — datos, rutas e íconos.
- `src/api.ts` — cliente de la API (auth/browser), usado por el home.
- `src/assets/` — imágenes (hero, perfiles, blog, íconos).
