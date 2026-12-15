# landingpagetrys

Réplica estática del landing page de tryst.link construida con React, TypeScript
y Vite. Trabajo colaborativo de pasantía. El repositorio contiene únicamente el
frontend: no requiere API, backend ni base de datos para compilar y servir.

## Requisitos

- Node.js 18+ y npm

## Desarrollo local

```powershell
npm install
npm run dev
```

Abrí la URL que indique Vite.

## Build de producción

```powershell
npm run build
```

El sitio listo para publicar queda en `dist/`. Copiá el contenido de esa
carpeta a la raíz pública del servidor. El servidor debe devolver `index.html`
para las rutas de la SPA y servir los archivos de `assets/`. `nginx.main.conf`
contiene una configuración de Nginx que hace ambas cosas.

### Publicar con Docker

Requisitos: Docker Engine y Docker Compose v2. Desde la carpeta que contiene
`compose.yaml`:

```sh
docker compose up -d --build
```

El contenedor expone el frontend en `127.0.0.1:8080`. Un reverse proxy
(por ejemplo Caddy o Nginx) debe atender el dominio y reenviar a ese puerto.

Logs y detención:

```sh
docker compose logs -f frontend
docker compose down
```

## Verificar cambios

```powershell
npm run lint
```

## Estructura

- `src/App.tsx` — aplicación principal (rutas: home, search, profile, blog,
  client-guide, sex-work-faq, beginnings).
- `src/main.tsx` — punto de entrada; renderiza `<App />`.
- `src/data.ts`, `src/pages.ts`, `src/icons.ts` — datos, rutas e íconos.
- `src/profiles.json` — dataset de perfiles usado por el buscador.
- `src/assets/` — imágenes (hero, blog, íconos).
