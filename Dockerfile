# Stage 1: Build
FROM node:20-alpine AS build
WORKDIR /app
ARG VITE_API_BASE_URL=
ARG VITE_GOOGLE_CLIENT_ID=
ARG VITE_ENABLE_MOCK_API=false
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_GOOGLE_CLIENT_ID=$VITE_GOOGLE_CLIENT_ID
ENV VITE_ENABLE_MOCK_API=$VITE_ENABLE_MOCK_API
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Serve with Nginx
# Usamos nginx:alpine sin el entrypoint automático de templates
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
# Plantilla con ${BACKEND_URL} para Render
COPY nginx.conf.template /nginx.conf.template
# Config por defecto para Docker Compose local (resuelve altoque-backend por red interna)
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
# En Render: BACKEND_URL está seteado → se procesa la plantilla y sobreescribe el default.
# En Docker Compose local: BACKEND_URL no está seteado → se usa nginx.conf fijo.
CMD ["/bin/sh", "-c", "if [ -n \"$BACKEND_URL\" ]; then envsubst '$BACKEND_URL' < /nginx.conf.template > /etc/nginx/conf.d/default.conf; fi && nginx -g 'daemon off;'"]
