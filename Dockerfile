# --- Etapa de build ---
FROM node:22-slim AS build

WORKDIR /app

# Repo solo-home: no necesita variables de build (el login y su config de
# dos dominios se removieron). El home es una SPA estatica.

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# --- Etapa de servido ---
FROM nginx:1.27-alpine

# Home = SPA pura sin backend. Sirve en cualquier dominio (server_name _),
# p. ej. trystlink.duckdns.org. Se puede sobreescribir con --build-arg.
ARG NGINX_CONF=nginx.main.conf
COPY ${NGINX_CONF} /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
