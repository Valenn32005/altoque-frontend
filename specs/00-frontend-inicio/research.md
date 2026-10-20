# Research & Technical Decisions: Inicialización del Proyecto Frontend AlToque

**Feature**: `00-frontend-inicio`  
**Date**: 2026-10-15  
**Status**: Completed  

---

## 1. Bundler y Herramienta de Construcción: Vite vs Webpack / Next.js

### Estado: [CONFIRMADO POR EL EQUIPO]
* **Opción Aprobada**: **Vite** (`vite` + `@vitejs/plugin-react`)
* **Alternativas Evaluadas**: 
  - Webpack (Create React App o configuración manual)
  - Next.js (React Framework fullstack con App Router)

### Rationale
- **Velocidad y Developer Experience**: Vite utiliza ES Modules (ESM) nativos en desarrollo respaldado por esbuild, lo que permite un tiempo de arranque (cold start) casi instantáneo (< 500ms) y un reemplazo de módulos en caliente (HMR) inmediato, sin importar el crecimiento de la base de código.
- **Configuración declarativa y ligera**: `vite.config.ts` requiere un mínimo de configuración inicial para React + TypeScript + aliases de paths (`@/components`, etc.).
- **Variables de entorno seguras por diseño**: Vite provee de forma nativa `import.meta.env` con prefijo `VITE_`, garantizando que únicamente las variables explícitamente públicas se expongan al cliente en el bundle compilado.
- **Empaquetado optimizado**: Para producción, Vite utiliza Rollup para generar bundles CSS/JS particionados (code splitting) y optimizados para navegadores modernos.

### Alternativas Consideradas
- **Webpack / Create React App**:
  - *Pros*: Históricamente consolidado en proyectos antiguos.
  - *Contras*: Create React App está oficialmente deprecado por el equipo de React. Webpack manual requiere cientos de líneas de configuración de loaders (`ts-loader`, `babel-loader`, `css-loader`, `postcss-loader`) y sufre de tiempos de recarga lentos en desarrollo.
- **Next.js**:
  - *Pros*: Soporte nativo para Server-Side Rendering (SSR) y optimización SEO.
  - *Contras*: Introduce un runtime de Node.js en el backend para renderizado de servidor, lo cual colisiona con la arquitectura de AlToque donde el backend es una API REST desacoplada en Spring Boot 3 / PostgreSQL. Añade complejidad innecesaria para un SPA tipo dashboard/marketplace interactivo.

### Conclusión
Se ratifica **Vite** como la herramienta oficial de bundling y desarrollo. Decisión confirmada por el equipo.

---

## 2. Cliente HTTP: Axios vs Fetch Nativo

### Estado: [CONFIRMADO POR EL EQUIPO]
* **Opción Aprobada**: **Axios** (`axios`)
* **Alternativa Evaluada**: **Fetch API nativo del navegador** (con helper / wrapper propio)

### Rationale
- **Interceptores centralizados de Request y Response**: Es el punto crítico para la arquitectura. Permite inyectar de forma transparente el header `Authorization: Bearer <jwt>` en futuras historias de usuario una vez implementado el login en Spring Security, así como interceptar respuestas 401/403 para redireccionar al login o renovar tokens (refresh token).
- **Manejo consistente de errores**: Axios rechaza automáticamente las promesas cuando el código de estado HTTP se encuentra fuera del rango 2xx (ej. 400 Bad Request, 500 Internal Server Error, 503 Service Unavailable), simplificando la captura de fallos en la capa de servicios (`src/services/`). En `fetch`, respuestas 4xx/5xx resuelven exitosamente y exigen verificar manualmente `response.ok` en cada llamada.
- **Serialización y deserialización automática**: Transforma automáticamente objetos JavaScript a JSON en peticiones `POST`/`PUT` y parsea respuestas JSON a objetos tipados sin necesidad de llamar `.json()`.
- **Tipado TypeScript fluido**: Permite tipar el retorno de las llamadas de forma directa mediante genéricos: `apiClient.get<HealthResponse>('/api/v1/health')`.
- **Soporte de Timeout integrado**: Permite configurar un tiempo máximo de espera por petición (`timeout: 5000`) de forma declarativa sin lidiar manualmente con `AbortSignal.timeout()`.

### Alternativas Consideradas
- **Fetch API nativo**:
  - *Pros*: No añade dependencias externas al `package.json` (cero KB adicionales en node_modules).
  - *Contras*: Obliga a reinventar la rueda desarrollando una capa de interceptores casera, middleware de captura de errores y funciones auxiliares para timeouts y parseo JSON, aumentando el costo de mantenimiento y el riesgo de bugs sutiles entre miembros del equipo.

### Conclusión
Se ratifica **Axios** encapsulado dentro de una instancia única (`src/services/apiClient.ts`), cumpliendo estrictamente con el principio constitucional de desacoplamiento de servicios. Decisión confirmada por el equipo.

---

## 3. Gestor de Paquetes: npm vs pnpm

### Estado: [CONFIRMADO POR EL EQUIPO]
* **Opción Aprobada**: **npm** (estándar incluido con Node.js LTS)
* **Alternativa Evaluada**: **pnpm**

### Rationale
- **Universalidad**: Viene preinstalado con cualquier distribución de Node.js (18 LTS o 20 LTS). No requiere que ningún integrante del equipo instale herramientas globales adicionales (`corepack enable` o `npm i -g pnpm`).
- **Reproducibilidad**: Mediante `package-lock.json` y el comando `npm ci`, garantiza instalaciones determinísticas en entornos de integración continua y Docker.

### Alternativa Considerada (pnpm)
- *Pros*: Menor consumo de espacio en disco gracias a su content-addressable storage y resolución de dependencias más estricta.
- *Contras*: Puede requerir pasos de configuración adicionales en ciertos entornos y en desarrolladores con poca experiencia en el ecosistema.
- *Conclusión*: Se ratifica **npm** como el gestor de paquetes oficial del proyecto.

---

## 4. Estrategia de Estilos: Tailwind CSS v3

### Decisión
Adoptar **Tailwind CSS v3** con `postcss` y `autoprefixer`.

### Rationale
- Está explícitamente indicado en las reglas del proyecto (`.agents/skills/rules.md`) y en la Constitución.
- Permite construir componentes UI responsivos con clases de utilidad directamente en el JSX/TSX sin crear archivos CSS dispersos ni lidiar con especificidad de selectores en cascada.
- Su motor JIT (Just-In-Time) genera únicamente el CSS utilizado en producción, manteniendo el tamaño del archivo final en unos pocos kilobytes.

---

## 5. Estrategia de Testing Unitario y de Integración UI

### Estado: [CONFIRMADO POR EL EQUIPO]
* **Opción Aprobada**: **Vitest + React Testing Library** (`@testing-library/react`, `@testing-library/jest-dom`, `jsdom`)
* **Alternativa Evaluada**: **Jest + React Testing Library**

### Rationale
- **Sinergia nativa con Vite**: Vitest reutiliza la configuración de plugins, aliases y transformaciones TypeScript de `vite.config.ts`, ejecutando tests de forma ultrarrápida sin necesidad de configurar Babel o `ts-jest`.
- **API compatible con Jest**: Provee `describe`, `it`, `expect` y `vi.mock` con la misma sintaxis que Jest, facilitando su adopción inmediata.
- **Testing centrado en el usuario**: React Testing Library evalúa los componentes desde la perspectiva del usuario final (buscando textos, roles ARIA y botones) en lugar de testear detalles de implementación internos.

---

## 6. Desacoplamiento Arquitectónico y Estructura de Capas Frontend

### Decisión
Estructurar el código fuente bajo el estándar:
```text
src/
├── assets/          # Imágenes, íconos y recursos estáticos
├── components/      # Componentes UI reutilizables y presentacionales
│   └── ui/          # Botones, tarjetas, alertas, insignias (badges)
├── hooks/           # Custom hooks para lógica de estado y llamadas a servicios
├── pages/           # Vistas o pantallas completas de la aplicación
├── services/        # Clientes HTTP, llamadas a endpoints y manejo de red
│   ├── apiClient.ts # Instancia Axios configurada con baseURL e interceptores
│   └── health.ts    # Servicio para consulta del endpoint /api/v1/health
└── types/           # Interfaces TypeScript espejo de los DTOs del backend
    └── health.ts    # HealthResponse, ComponentHealthDTO
```

### Rationale
- Garantiza cumplimiento absoluto de los Principios I y II de la Constitución:
  1. Ningún componente importa Axios o ejecuta peticiones de red; consumen servicios o hooks.
  2. Todo modelo de datos de red está tipado con interfaces TypeScript en `src/types/` que reflejan los contratos DTO del backend de AlToque.
