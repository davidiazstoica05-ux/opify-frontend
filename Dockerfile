# Imagen del front (issue #30). Dos etapas: Node compila Angular y nginx sirve los ficheros generados.

# ---------- Etapa 1: compilar con Node 22 ----------
FROM node:22-alpine AS build
WORKDIR /app

# Primero solo las dependencias: si no cambian, Docker reutiliza la capa del npm ci
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---------- Etapa 2: servir con nginx ----------
# Imagen de nginx que no se ejecuta como root (por eso escucha en el 8080 y no en el 80)
FROM nginxinc/nginx-unprivileged:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/opify-frontend/browser /usr/share/nginx/html

EXPOSE 8080
