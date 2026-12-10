# justhome — Home

Frontend del **home / landing** del proyecto (React + TypeScript + Vite).

Este repositorio contiene **solo el home**. La página de **login** se desarrolla
aparte (otro colega) y vive en su propio dominio; aquí únicamente se enlaza a él.

Código base tomado de `trys` (rama `landingpage`, carpeta `frontm`). El login se
**eliminó por completo** de este proyecto para que no choque con el del colega:
se quitaron las páginas de login/registro (`LoginApp.tsx`, las páginas internas
de login/sign-up/password/confirmation/support que vivían en `App.tsx`), el
cliente de auth (`api.ts`), la configuración de dos dominios (`config.ts`) y los
CSS/nginx del login.

Los botones **Log in** y **Sign up** se mantienen en la UI pero **no redirigen a
nada** por ahora (están inertes). Cuando el login del colega esté listo, deberán
apuntar a su dominio en `.link` (ver los `TODO` en `src/App.tsx`).

## Requisitos

- Node.js 18+ y npm

## Ejecutar en local (PowerShell)

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

Abre la URL que indique Vite.

## Verificar

```powershell
npm run build
npm run lint
```

## Estructura

- `src/App.tsx` — aplicación del home (rutas: home, search, profile, blog,
  client-guide, sex-work-faq, beginnings).
- `src/main.tsx` — punto de entrada; renderiza `<App />`.
- `src/data.ts`, `src/pages.ts`, `src/icons.ts` — datos, rutas e íconos.
- `src/assets/` — imágenes (hero, perfiles, blog, íconos).
