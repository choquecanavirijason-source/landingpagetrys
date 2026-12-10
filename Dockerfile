# --- Etapa de build ---
FROM node:22-slim AS build

WORKDIR /app

# Variables de build: se embeben en el bundle (corren en el navegador).
# APP_MODE decide si este build sirve el flujo de login o el resto del sitio.
ARG VITE_API_URL=/
ARG VITE_APP_MODE=main
ARG VITE_LOGIN_ORIGIN=https://tryps.duckdns.org
ARG VITE_APP_ORIGIN=https://trys-app.duckdns.org
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_APP_MODE=$VITE_APP_MODE
ENV VITE_LOGIN_ORIGIN=$VITE_LOGIN_ORIGIN
ENV VITE_APP_ORIGIN=$VITE_APP_ORIGIN

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Etapa de servido ---
FROM nginx:1.27-alpine

# NGINX_CONF elige qué conf copiar: nginx.login.conf (con backend) o
# nginx.main.conf (SPA pura). Debe ser una ruta relativa al contexto.
ARG NGINX_CONF=nginx.conf
COPY ${NGINX_CONF} /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
