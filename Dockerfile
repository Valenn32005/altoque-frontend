# Stage 1: Build
FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_API_BASE_URL=
ARG VITE_GOOGLE_CLIENT_ID=
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# Copia la plantilla de configuración de nginx
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
# nginx.conf fijo para Docker Compose local (hostname altoque-backend)
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
# Si se define BACKEND_URL, reemplaza la plantilla; si no, usa nginx.conf fijo
CMD ["/bin/sh", "-c", "if [ -n \"$BACKEND_URL\" ]; then envsubst '$BACKEND_URL' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf; fi && nginx -g 'daemon off;'"]
