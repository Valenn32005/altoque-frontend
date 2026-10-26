# Research: Configuración de Disponibilidad para Trabajos Urgentes (US 21)

## Contexto del Proyecto

- **Stack**: React 19, TypeScript, Tailwind CSS, Vite, Axios, React Router v6, Vitest + React Testing Library.
- **Constitución**:
  - Principio I: Separación estricta entre Componente (UI) -> Custom Hook -> Servicio (API Client).
  - Principio II: Tipado estricto con DTOs de backend en `src/types/`.
  - Principio III: Validación y gestión controlada de estados y errores.
  - Principio VI: Fidelidad visual absoluta con `docs/ui-reference/US-21A.png` y `docs/ui-reference/US-21B.png`.

---

## Decisiones Técnicas y de Diseño

### 1. Ruta y Estructura de Navegación

- **Decisión**: La vista se montará en la ruta protegida `/mi-disponibilidad` (con alias o redirección si aplica desde `/disponibilidad`), accesible únicamente para usuarios con rol `PROFESSIONAL`.
- **Rationale**: Mantiene coherencia con las rutas existentes en el frontend (`/mi-perfil`, `/mi-perfil/editar`, `/mi-portfolio`, `/solicitudes`). Se integra en `DashboardLayout` para conservar la experiencia privada del profesional con su sidebar y topbar estandarizados.
- **Alternativas consideradas**:
  - Integrar esta configuración dentro de `/mi-perfil/editar`: Rechazado porque la especificación, los mockups de diseño de referencia (`US-21A.png` y `US-21B.png`) y la historia de usuario US 21 definen una pantalla autónoma de gestión de disponibilidad con navegación propia y layout de panel.

---

### 2. Contrato de Integración con el Backend

- **Decisión**: Consumir los endpoints REST existentes y ya operativos en el backend:
  1. `GET /api/v1/professionals/me/profile`: Retorna el perfil propio (`ProfessionalProfileOwnResponse`) con la propiedad booleana `active`.
  2. `PATCH /api/v1/professionals/me/profile`: Envía el payload `{ active: boolean }` para conmutar la disponibilidad de recepción de solicitudes urgentes.
- **Rationale**: El backend ya implementa la semántica PATCH y la persistencia de la bandera `active` sobre el perfil del profesional autenticado. Se reutiliza la capa base en `src/services/professionalService.ts` y las interfaces de `src/types/professional.ts`.
- **Alternativas consideradas**:
  - Crear un endpoint ad-hoc `/api/v1/professionals/me/availability`: Innecesario y violaría la restricción de que el backend ya está terminado.

---

### 3. Gestión de Estado Asíncrono y Custom Hook

- **Decisión**: Implementar un custom hook dedicado `useProfessionalAvailability` (o extender compositivamente `useMyProfessionalProfile` / `professionalService`) que exponga:
  - `isActive: boolean`
  - `isLoading: boolean`
  - `isUpdating: boolean`
  - `error: string | null`
  - `successBannerVisible: boolean`
  - `toggleAvailability: (targetState?: boolean) => Promise<boolean>`
  - `dismissSuccessBanner: () => void`
- **Rationale**: Desacopla la lógica de red y estado de sincronización del componente visual (Principio I). Permite gestionar la actualización con reversión automática en caso de error de red (rollback) e inhabilitar interacciones durante el vuelo de la petición (prevención de condiciones de carrera).
- **Alternativas consideradas**:
  - Manipular `useState` directamente dentro del componente de página: Rechazado terminantemente por el Principio I de la Constitución de AlToque.

---

### 4. Fidelidad Visual e Implementación de Componentes UI

- **Decisión**: Maquetar la vista respetando con exactitud los elementos de `docs/ui-reference/US-21A.png` y `US-21B.png`:
  - **Título principal**: `Mi disponibilidad` (`font-heading text-2xl font-bold text-brand-ink`).
  - **Subtítulo**: `Configurá si querés recibir solicitudes urgentes.` (`text-sm text-brand-muted`).
  - **Banner de Confirmación** (visible solo cuando `active === true`): Contenedor verde claro (`bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl p-4`) con el texto exacto:
    - *"¡Listo, te activaste para trabajos urgentes!"*
    - *"Ahora podés recibir solicitudes urgentes acordes a tu disponibilidad."*
  - **Tarjeta de Configuración** (`bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5`):
    - Fila con título "Aceptar trabajos urgentes", descripción y Switch/Toggle interactivo accesible (con rol `switch`, `aria-checked` y animación suave).
    - Fila "Estado actual" con badge:
      - Inactivo: `bg-slate-100 text-slate-700` ("Inactivo · No recibís urgentes").
      - Activo: `bg-emerald-100 text-emerald-800` ("Activo · Recibís urgentes").
    - Callout Azul: Fondo `bg-blue-50 border border-blue-100 text-blue-900 rounded-xl p-3.5` (*"Visible para el sistema: cuando un Cliente publica una solicitud urgente, solo se consideran los profesionales que tienen esta opción activada."*).
    - Callout Ámbar: Fondo `bg-amber-50 border border-amber-100 text-amber-900 rounded-xl p-3.5` (*"El sistema no te asigna trabajos automáticamente. Siempre decidís vos si cotizar."*).
  - **Tarjeta "Cómo funciona"** (`bg-white rounded-2xl border border-slate-200 p-6 shadow-sm`):
    - Título `Cómo funciona` (`text-base font-bold text-slate-800 mb-3`).
    - Lista no ordenada con viñetas estilizadas conteniendo los 3 principios operativos.
- **Rationale**: Asegura el 100% de cumplimiento con el Principio VI (Fidelidad Visual y Maquetación de Referencia).

---

### 5. Estrategia de Testing

- **Decisión**: Crear tests exhaustivos con Vitest y React Testing Library:
  - `src/hooks/useProfessionalAvailability.test.ts`: Pruebas unitarias del hook simulando respuestas exitosas y de error del servicio, validando rollback de estado ante fallos.
  - `src/pages/MiDisponibilidadPage.test.tsx`: Pruebas de integración de UI verificando renderizado inicial (cargando, inactivo, activo), interacción con el switch, visualización y desaparición de banners informativos y badges, y manejo de errores con toasts/alertas.
