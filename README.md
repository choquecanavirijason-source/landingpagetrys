# justhome — Frontend

Sitio estático de home/landing construido con React, TypeScript y Vite. Este
repositorio contiene únicamente el frontend: no incluye ni requiere API,
backend, base de datos o variables de entorno para compilar y publicar.

El botón **Log in** y el enlace **Login** del pie dirigen a
`https://tryps.duckdns.org/`. **Sign up** no tiene destino todavía.

## Requisitos

- Node.js 18+ y npm

## Desarrollo local

```powershell
npm install
npm run dev
```

Abre la URL que indique Vite.

## Preparar para el servidor

```powershell
npm run build
```

El sitio listo para publicar queda en `dist/`. Copia **el contenido** de esa
carpeta a la raíz pública del sitio en el servidor (por ejemplo,
`/var/www/justhome`). El servidor debe devolver `index.html` para las rutas de
la SPA y servir los archivos de `assets/`; `nginx.main.conf` contiene una
configuración de Nginx que hace ambas cosas.

### Publicar con Docker y HTTPS

El servidor ya tiene Caddy atendiendo el dominio. Por eso el contenedor publica
el frontend solo en `127.0.0.1:8080` y no intenta ocupar los puertos 80/443.
Requisitos: Docker Engine y Docker Compose v2. Sube el proyecto al servidor y,
desde la carpeta que contiene `compose.yaml`, ejecuta:

```sh
docker compose up -d --build
```

Después, la configuración Caddy existente debe enviar el dominio al frontend:

```caddyfile
trystlink.duckdns.org {
    reverse_proxy 127.0.0.1:8080
}
```

Integra la directiva `reverse_proxy` en el bloque existente del dominio; no
reemplace el archivo Caddy completo, ya que puede contener otros sitios. Caddy
gestiona HTTPS automáticamente cuando los registros DNS apuntan al servidor y
los puertos TCP 80/443 están accesibles.

Para consultar logs o detener el sitio:

```sh
docker compose logs -f frontend
docker compose down
```

## Verificar cambios

```powershell
npm run lint
```

## Estructura

- `src/App.tsx` — aplicación del home (rutas: home, search, profile, blog,
  client-guide, sex-work-faq, beginnings).
- `src/main.tsx` — punto de entrada; renderiza `<App />`.
- `src/data.ts`, `src/pages.ts`, `src/icons.ts` — datos, rutas e íconos.
- `src/assets/` — imágenes (hero, perfiles, blog, íconos).
