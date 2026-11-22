# AlToque — Frontend

**AlToque** es un marketplace de servicios que conecta a clientes que necesitan reparaciones, mantenimiento o mejoras en el hogar con profesionales de oficio verificados.

Este repositorio contiene la **Single Page Application (SPA) frontend**. La API reside en el repositorio hermano [`Backend_AlToque`](https://github.com/GDSIAlToque/Backend_AlToque). El proyecto se desarrolla en el marco de la materia **Gestión del Desarrollo de Sistemas de Información (GDSI)** de la FIUBA (Grupo 1).

El frontend cubre registro y verificación de cuentas, publicación y búsqueda de solicitudes, cotizaciones, chat en tiempo real, pagos con retención de fondos, disputas, calificaciones, verificación de identidad y panel de administración.

---

## Tabla de contenidos

1. [Descripción de la aplicación](#descripción-de-la-aplicación)
2. [Visión del producto](#visión-del-producto)
3. [Alcance (Es / No Es / Hace / No Hace)](#alcance-es--no-es--hace--no-hace)
4. [Características principales del MVP](#características-principales-del-mvp)
5. [Equipo](#equipo)
6. [Stack y tecnologías](#stack-y-tecnologías)
7. [Requisitos previos](#requisitos-previos)
8. [Estructura del proyecto](#estructura-del-proyecto)
9. [Variables de entorno](#variables-de-entorno)
10. [Instalación paso a paso](#instalación-paso-a-paso)
11. [Ejecución local](#ejecución-local)
12. [Cómo correr los tests](#cómo-correr-los-tests)
13. [Pruebas](#pruebas)
14. [Relación con otros servicios/repos](#relación-con-otros-serviciosrepos)
15. [Problemas comunes y soluciones](#problemas-comunes-y-soluciones)
16. [Despliegue](#despliegue)

---

## Descripción de la aplicación
**AlToque** es una plataforma web desarrollada en el marco de la materia **Gestión del Desarrollo de Sistemas de Información (GDSI)** de la **Facultad de Ingeniería de la Universidad de Buenos Aires (FIUBA)**. 

El sistema actúa como un intermediario de confianza que simplifica la contratación de servicios del hogar. Resuelve el problema clásico de la falta de referencias o contactos de confianza al centralizar la publicación de necesidades por parte de los clientes, la recepción y comparación de presupuestos (cotizaciones) de distintos profesionales, la gestión de pagos con retención de fondos (*escrow*), un sistema de resolución de disputas y un esquema robusto de reputación basado en calificaciones y reseñas verificadas.

---

## Visión del producto
* **Para:** Personas que necesitan resolver reparaciones, mantenimiento o mejoras en su hogar, y profesionales de oficio que buscan nuevas oportunidades de trabajo.
* **Quienes:** Necesitan encontrar un profesional confiable para resolver una necesidad concreta sin contar necesariamente con contactos previos, y profesionales que desean ofrecer sus servicios y conseguir nuevos clientes de forma directa.
* **Nuestro producto ("AlToque"):** Es un marketplace de servicios que conecta clientes con profesionales de distintos oficios.
* **Que:** Facilita a los clientes encontrar profesionales adecuados, comparar propuestas y contratar de manera segura, permitiendo a los prestadores construir reputación y acceder a nuevas oportunidades laborales.
* **Diferente a:** Alternativas como recomendaciones personales, grupos de WhatsApp, redes sociales, buscadores tradicionales y otras plataformas del mercado.
* **Nuestro valor diferencial:** Se destaca mediante un sistema de *matching* y recomendación según oficio, ubicación y disponibilidad, perfiles verificados, propuestas comparables, reputación basada en trabajos reales y herramientas de gestión de contratación y disputas.

---

## Alcance (Es / No Es / Hace / No Hace)

| **Es** | **No Es** |
| :--- | :--- |
| • Un marketplace que conecta la demanda de trabajos con la oferta de profesionales verificados.<br>• Un intermediario de confianza entre clientes y profesionales.<br>• Un espacio donde los profesionales construyen y muestran su reputación. | • Una empresa de oficios que ejecuta los trabajos directamente.<br>• Una red social o lista de contactos tradicional.<br>• Un organismo oficial de certificación o matriculación. |

| **Hace** | **No Hace** |
| :--- | :--- |
| • Publicación de necesidades y búsqueda de profesionales por oficio y zona.<br>• Envío, recepción y comparación de cotizaciones competitivas.<br>• Contratación y pago con retención temporal de fondos.<br>• Gestión de disputas, calificaciones y reseñas bidireccionales. | • No ejecuta los trabajos ni garantiza por sí mismo el resultado final.<br>• No fija obligatoriamente los precios ni decide qué profesional debe elegir el usuario.<br>• No otorga matrículas o certificaciones oficiales. |

---

## Características principales del MVP
* **Gestión de Cuentas y Perfiles:** Registro diferenciado para Clientes y Profesionales, validación de credenciales, declaraciones juradas de experiencia y carga de *portfolio*.
* **Solicitudes y Búsqueda:** Publicación de requerimientos de mantenimiento/reparación, filtros avanzados por zona, precio, calificación y marcado de disponibilidad para trabajos urgentes.
* **Cotizaciones y Chat:** Intercambio de propuestas económicas, estimaciones de tiempo, resumen comparativo y chat interno en tiempo real.
* **Pagos y Seguridad:** Pasarela de pagos con retención de fondos como garantía hasta la conformidad del servicio, historial de transacciones y comprobantes digitales.
* **Disputas y Reputación:** Sistema de apertura de reclamos con aporte de evidencias y calificaciones mutuas (1 a 5 estrellas con reseñas).

---

## Equipo

Desarrollado por el **Grupo 1** para el segundo cuatrimestre de **GDSI (FIUBA)**:

- Garcia Vazquez, Valentino
- Alonso, Franco Martin
- Beltrame Labanca, Agustin
- Van de Velde, Tomas
- Savone, Federico Miguel
- Gonzalez, Mailen

---

## Stack y tecnologías

| Capa | Tecnología | Versión |
| :--- | :--- | :--- |
| Lenguaje | TypeScript (modo estricto) | 5.9.3 (`^5.0.0`) |
| UI | React | 19.3.1 |
| Routing | React Router | 7.18.4 |
| Cliente HTTP | Axios | 1.20.0 |
| Bundler / dev server | Vite (con Rolldown) | 8.3.4 |
| Estilos | Tailwind CSS + PostCSS + Autoprefixer | 3.4.19 |
| Iconos | lucide-react | 1.60.0 |
| Tests | Vitest + jsdom + Testing Library | Vitest 5.0.5 |
| Linting / formato | ESLint 9 + Prettier 3 | — |
| Producción (contenedor) | Nginx sobre `nginx:alpine` | — |

Arquitectura en capas: `components/pages` → `hooks` → `services` → `apiClient`. Los componentes no llaman a `axios`/`fetch` directamente. El chat en tiempo real usa SSE (Server-Sent Events) con reconexión y un bus de eventos interno; no hay polling.

---

## Requisitos previos

| Requisito | Versión concreta | Observaciones |
| :--- | :--- | :--- |
| **Node.js** | **22.12 o superior** (recomendado) | Vite 8.3.4 exige `^20.19.0 \|\| >=22.12.0` y Vitest 5.0.5 exige `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`. Node 18 **no funciona** con esta versión de las dependencias. |
| **npm** | 10.x (el incluido con Node 22) | `package.json` no declara `engines` ni hay `.nvmrc`/`.node-version`. El proyecto usa `package-lock.json` v3. |
| **Docker y Docker Compose v2** | Opcional | Solo para ejecución en contenedor. Requiere la red externa `altoque-network`. Se recomienda Docker 24 o superior. |
| **Backend de AlToque** | Rama `dev` de `Backend_AlToque` | Debe estar escuchando en `http://localhost:8080`. Muchos flujos fallan sin él. |

Verificá tu entorno con:

```bash
node --version
npm --version
docker compose version
```

---

## Estructura del proyecto

```text
Frontend_AlToque/
├── public/                     # Favicon y archivos estáticos
├── docs/                       # Referencias visuales y prototipos (ui-reference/, prototypes/)
├── specs/                      # Especificaciones Spec Kit por feature (spec.md, plan.md, tasks.md)
├── .specify/                   # Constitución, plantillas y scripts del flujo Spec Kit
├── .opencode/commands/         # Comandos speckit.* para OpenCode
├── src/
│   ├── main.tsx                # Entrypoint (initTheme + ReactDOM.createRoot)
│   ├── App.tsx                 # Tabla de rutas y switch de layouts
│   ├── index.css               # Estilos globales (variables --c-* para Tailwind)
│   ├── components/             # Componentes por dominio (auth, chat, dashboard, admin, ...)
│   ├── pages/                  # Pantallas (incluye pages/admin/ y pages/disputes/)
│   ├── hooks/                  # Hooks de datos y orquestación (useAuth, useChat, ...)
│   ├── context/                # AuthContext (sesión en localStorage)
│   ├── services/               # Capa HTTP: apiClient, chatStream (SSE), pares real/mock
│   ├── types/                  # DTOs e interfaces TypeScript
│   ├── utils/                  # Helpers (mediaUrl, chatValidation, formateo, ...)
│   ├── constants/              # Rutas, provincias, reportes, iconos de roles
│   ├── assets/                 # Fuentes (Figtree, Poppins) e imágenes de gestos
│   └── test/setup.ts           # Setup global de Vitest (jest-dom, stubs de URL)
├── .env.example                # Plantilla de variables de entorno
├── Dockerfile                  # Build multi-stage (node:20-alpine → nginx:alpine)
├── docker-compose.yml          # Servicio `frontend` en la red externa `altoque-network`
├── nginx.conf                  # Config de Nginx para Docker Compose local
├── nginx.conf.template         # Config de Nginx para Render (usa ${BACKEND_URL})
├── vite.config.ts              # Puerto 4173, proxy /api y /media, config de Vitest
├── tsconfig.json               # TypeScript estricto, alias @/*
├── tailwind.config.js          # Tokens de tema (brand-*, night, paper)
├── eslint.config.js            # ESLint flat config
└── package.json                # Scripts y dependencias
```

Los tests están *colocados* junto al código (`Foo.tsx` → `Foo.test.tsx`). La documentación de features vive en `specs/<NN-nombre>/`.

---

## Variables de entorno

Copiá la plantilla antes de arrancar:

```bash
cp .env.example .env
```

> `.env` está ignorado por git y por Docker. **Nunca lo versiones ni compartas su contenido.**

| Variable | Descripción | Obligatoria | Valor de ejemplo |
| :--- | :--- | :---: | :--- |
| `VITE_API_BASE_URL` | URL base de la API del backend. Las rutas de la API ya incluyen `/api/v1/...`. | Sí | `http://localhost:8080` |
| `VITE_APP_TITLE` | Título de la aplicación. Declarada y tipada, pero actualmente no se consume en `src/`. | No | `AlToque` |
| `VITE_ENABLE_MOCK_API` | Cuando es `true`, los servicios con variante mock usan implementación en memoria en lugar de HTTP. | No | `false` |
| `VITE_GOOGLE_CLIENT_ID` | Client ID público de Google Identity Services. Si está vacío, el botón de Google queda en modo informativo. **Nunca incluyas un `client_secret` en el frontend.** | No | `<TU_CLIENT_ID_DE_GOOGLE>.apps.googleusercontent.com` |
| `BACKEND_URL` | URL del backend inyectada en `nginx.conf.template` mediante `envsubst` en el despliegue (Render). No se usa en el entorno local con `nginx.conf`. | Solo en deploy | `https://backend-altoque.onrender.com` |

### Secretos

El frontend **no define secretos propios**. El secreto lo consume el backend (`JWT_SECRET`, HS256, mínimo 32 caracteres). Podés generarlo con:

```bash
openssl rand -hex 32
```

Pegá el resultado en la línea `JWT_SECRET=` del `.env` del repositorio `Backend_AlToque`. No reutilices valores de ejemplo ni lo subas a git.

### Observaciones importantes

- Las variables `VITE_*` se **hornean en el bundle** durante `npm run build` o el build de Docker: cambiarlas exige **rebuild**, no solo reinicio.
- Con `VITE_API_BASE_URL=http://localhost:8080` (valor de la plantilla) las peticiones van directo al backend y el proxy de Vite para `/api` y `/media` **no se utiliza**; en ese caso el backend debe permitir CORS desde `http://localhost:4173`. El proxy de Vite sí se usa si dejás la variable vacía y las rutas quedan relativas.
- El timeout por defecto del cliente HTTP es de **120 000 ms**, intencionalmente alto para sobrevivir al *cold start* del plan gratuito de Render. No lo reduzcas sin evaluar ese escenario.

---

## Instalación paso a paso

```bash
git clone https://github.com/GDSIAlToque/Frontend_AlToque.git
cd Frontend_AlToque
cp .env.example .env
npm ci
```

Si no tenés `package-lock.json` sincronizado podés usar `npm install`, pero el Dockerfile y la instalación reproducible usan `npm ci`.

Verificá que `VITE_API_BASE_URL` en tu `.env` apunte al backend:

```bash
grep VITE_API_BASE_URL .env
```

---

## Ejecución local

### Sin Docker

Terminal 1 — backend (ver [Relación con otros servicios](#relación-con-otros-serviciosrepos)):

```bash
cd ../Backend_AlToque
docker compose up --build -d
curl -i http://localhost:8080/api/v1/health
```

Terminal 2 — frontend:

```bash
cd ../Frontend_AlToque
npm run dev
```

Abrí **http://localhost:4173/**. El servidor de desarrollo corre en el puerto **4173** (no 5173).

Para previsualizar el build de producción:

```bash
npm run build
npm run preview
```

`npm run build` ejecuta primero `tsc` y luego `vite build`, y genera `dist/`.

### Con Docker

El `docker-compose.yml` declara la red `altoque-network` como **externa**: creala una vez si no existe.

```bash
docker network create altoque-network
docker compose up --build
```

El frontend queda en **http://localhost:4173/** (mapeo host `4173` → contenedor `80`). Nginx proxyea `/api/`, `/media/` y `/api/v1/chat/stream` hacia `http://altoque-backend:8080`, por lo que el backend debe estar levantado en la misma red con ese nombre de servicio.

Para bajarlo:

```bash
docker compose down
```

---

## Cómo correr los tests

```bash
npm test
```

Otros comandos útiles:

```bash
npm run test:watch
npm run test -- src/utils/dni.test.ts
npx vitest run src/services/chatStream.test.ts
npm run typecheck
npm run lint
```

Secuencia recomendada antes de cerrar una tarea: `npm run lint` → `npm run typecheck` → `npm test`.

| Comando | Qué hace |
| :--- | :--- |
| `npm run dev` | Levanta Vite en `http://localhost:4173/` |
| `npm run build` | `tsc && vite build` → `dist/` |
| `npm run preview` | Previsualiza `dist/` (puerto 4173 por defecto de Vite) |
| `npm test` | `vitest run` (ejecución única) |
| `npm run test:watch` | Vitest en modo watch |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `eslint . --ext ts,tsx` |

Los tests son unitarios y de componentes (React Testing Library + jsdom, ~360 archivos). **No requieren backend ni servicios externos**. Configuración en `vite.config.ts` (`globals: true`, `environment: 'jsdom'`, `setupFiles: './src/test/setup.ts'`). La cobertura se genera con `npm run test:coverage`. El repositorio no tiene integración continua configurada.

Al montar `AuthProvider` en un test se disparan `getStoredSession`, `getMyProfessionalProfile` y `getMyClientProfile`: mockeá esos módulos o el test puede fallar/colgar.

Para formatear un archivo (no existe script `format`):

```bash
npx prettier --write src/ruta/al/archivo.tsx
```

---

## Pruebas

### Cómo ejecutarlas

```bash
# Unitarias y de componentes (Vitest + jsdom)
npm test

# Con reporte de cobertura (HTML en coverage/index.html)
npm run test:coverage

# End-to-end (Playwright)
npm run test:e2e
```

Los E2E viven en este repositorio (`e2e/`) porque son los que conducen el navegador y validan lo que ve el usuario; el backend solo expone la API. Antes de `npm run test:e2e` hay que tener levantados los tres servicios:

```bash
# 1) Backend + PostgreSQL + Mailpit + verification-service (repo Backend_AlToque)
cd ../Backend_AlToque
docker compose up --build -d

# 2) Frontend (este repo)
cd ../Frontend_AlToque
docker compose up --build -d

# 3) Si Playwright aún no tiene el navegador:
npx playwright install chromium

# 4) Ejecutar E2E
npm run test:e2e
```

El reporte HTML de Playwright se genera en `playwright-report/index.html`. Se puede apuntar a otro entorno con `E2E_BASE_URL`, `E2E_API_URL` y `E2E_MAILPIT_URL`.

### Tipos de pruebas

| Nivel | Framework | Qué cubre |
| :--- | :--- | :--- |
| Unitarias | Vitest | Validaciones, formateo, servicios con `apiClient` mockeado (URL, payload, 401/403/503). |
| Componentes | React Testing Library | Render, interacción y estados de carga, error y vacío de pantallas principales. |
| Rutas | Vitest + `MemoryRouter` | Redirección a `/login` sin sesión, roles `CLIENT`/`PROFESSIONAL`/`ADMIN`, denegación de acceso y usuario autenticado en `/login`. |
| End-to-end | Playwright (Chromium) | Login correcto/incorrecto, persistencia de sesión, registro + verificación por correo (Mailpit), token inválido, backend caído y health check. |

### Requisitos previos

- Node.js 22.12+ y npm.
- Docker daemon activo para los E2E (los servicios se levantan con Compose; requieren la red `altoque-network`).
- `npx playwright install chromium` la primera vez.
- Sin credenciales reales: se usan correos `@gmail.com` ficticios capturados por Mailpit y claves de prueba.

### Resultados y cobertura (última ejecución)

| Suite | Pruebas | Fallos | Skipped | Cobertura |
| :--- | :--- | :---: | :---: | :--- |
| Vitest (`npm test`) | 3289 | 0 | 0 | Statements **84,40 %**, ramas 77,40 %, funciones 84,64 %, líneas **84,94 %** |
| Playwright (`npm run test:e2e`) | 8 | 0 | 2 | — (flujos críticos UI ↔ API) |

Los dos E2E omitidos (`pago rechazado` y `verificación de identidad fallida`) requieren una cotización aceptada y fixtures biométricas. El caso de ruta inválida ya está corregido y cubierto: `/mis-trabajos/abc/liquidacion` muestra un error con acciones de salida en lugar de quedar en carga infinita.

---

## Relación con otros servicios/repos

| Servicio | Repositorio | Dirección local | Rol |
| :--- | :--- | :--- | :--- |
| Frontend | `Frontend_AlToque` (este repo) | `http://localhost:4173/` | SPA (Vite en dev, Nginx en Docker) |
| Backend API | `Backend_AlToque` | `http://localhost:8080` | API REST `/api/v1/**`, archivos `/media/**`, SSE `/api/v1/chat/stream` |
| PostgreSQL | (Docker del backend) | `localhost:5432` (interno `postgres:5432`) | Base de datos |
| Mailpit | (Docker del backend) | UI `http://localhost:8025`, SMTP `localhost:1025` | Captura local de correos de verificación |

### Orden de arranque

1. Backend: `cp .env.example .env`, generar `JWT_SECRET` y ejecutar `docker compose up --build -d` en `Backend_AlToque`.
2. Esperar a `curl -i http://localhost:8080/api/v1/health` → HTTP 200 con `"status":"UP"`.
3. Frontend: `npm run dev` (o `docker compose up --build` en este repo, con la red `altoque-network` creada).
4. Abrir `http://localhost:4173/`.

Sin backend, la UI se sirve pero las llamadas a la API fallan. Para desarrollar sin backend podés usar `VITE_ENABLE_MOCK_API=true` en servicios que tengan variante mock (`solicitudService` no la tiene).

### Puntos de acoplamiento

- `VITE_API_BASE_URL` debe apuntar al puerto 8080; `BACKEND_URL` (Nginx) al mismo backend en producción.
- `GOOGLE_CLIENT_ID` del backend debe coincidir con `VITE_GOOGLE_CLIENT_ID` del frontend para aceptar el `id_token`.
- El backend envía el enlace de verificación a `${APP_VERIFICATION_BASE_URL}?token=...`, por defecto `http://localhost:4173/verificar-cuenta`.
- El límite de subida del backend (35 MB) debe coincidir con `client_max_body_size 35m` de `nginx.conf`.
- Al usar Docker, ambos repos deben compartir la red `altoque-network` y el nombre de servicio `altoque-backend`.

---

## Problemas comunes y soluciones

**`npm run dev` o `npm test` fallan con errores de Node / "engine"**
Vite 8 y Vitest 5 requieren Node 20.19+ y 22.12+ respectivamente. Actualizá Node (`node --version`) a 22.12 o superior. `package.json` no declara `engines`, así que `npm ci` no avisa.

**La UI abre pero todo da error de red / CORS**
El backend no está levantado o `VITE_API_BASE_URL` apunta a otro host. Verificá `curl -i http://localhost:8080/api/v1/health` y el valor de la variable. Recordá que con una URL absoluta el proxy de Vite no interviene.

**Cambié una variable `VITE_*` y no surte efecto**
Las variables se hornean en el build. Reiniciá `npm run dev` en desarrollo; en producción necesitás un **rebuild** del bundle.

**`docker compose up --build` falla con "network altoque-network not found"**
La red es externa. Creala con `docker network create altoque-network` y volvé a levantar.

**El enlace del correo de verificación abre un 404**
`APP_VERIFICATION_BASE_URL` del backend debe ser `http://localhost:4173/verificar-cuenta` (puerto y ruta del frontend). Ajustalo en el `.env` del backend y recreá el contenedor.

**Los tests que usan `AuthProvider` cuelgan**
Mockeá `authService.getStoredSession`, `professionalService.getMyProfessionalProfile` y `clientProfileService.getMyClientProfile`, como en `src/pages/LoginPage.test.tsx`.

**Documentación vieja menciona `localhost:5173`**
Algunos archivos en `specs/` conservan ese puerto histórico. El código fija **4173** en `vite.config.ts`; confiá en el código.

**Las imágenes del portfolio no cargan en producción**
`src/utils/mediaUrl.ts::toMediaSrc()` solo reescribe URLs `localhost`/`127.0.0.1` con `/media/`. Revisá `MEDIA_PUBLIC_BASE_URL` en el backend.

---

## Despliegue

El deploy de producción se realiza en **Render** (no hay `render.yaml` en el repo; la configuración vive en el dashboard).

- El servicio frontend compila con `npm run build` y sirve `dist/` mediante Nginx.
- Antes del build deben estar definidas `VITE_GOOGLE_CLIENT_ID` y cualquier otra `VITE_*` (se hornean en el bundle).
- En runtime, si `BACKEND_URL` está definida, el `CMD` del Dockerfile aplica `envsubst` sobre `nginx.conf.template` y reemplaza la configuración fija; el proxy apunta a esa URL. Valor esperado: la URL pública del backend (por ejemplo `https://backend-altoque.onrender.com`).
- `VITE_*` exige **rebuild**; el resto de variables solo requiere redeploy.
- El CORS del backend debe incluir el dominio público del frontend.
