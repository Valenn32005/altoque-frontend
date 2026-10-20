# Research & Technical Decisions: Visualización del Perfil del Profesional (US 31)

Este documento consolida las decisiones técnicas, patrones de diseño de componentes, estrategia de routing y tipado para la visualización del perfil público del profesional en AlToque.

---

## 1. Estrategia de Enrutamiento y Navegación (Routing)

### Contexto
El cliente debe poder acceder a la ficha del profesional mediante una URL directa (`/profesionales/:id`) y navegar desde múltiples puntos de entrada (resultados de búsqueda, lista de cotizaciones y favoritos), manteniendo el historial del navegador para volver atrás. Actualmente, la inicialización del frontend no contaba con una librería de routing declarativo instalada.

### Decisión
Adoptar **`react-router-dom` (versión 6 o 7 compatible)** como estándar de enrutamiento del proyecto:
- Configuración de `createBrowserRouter` o `<BrowserRouter>` en `src/App.tsx`.
- Definición de rutas:
  - `/`: `HomePage` (Bienvenida y estado del sistema)
  - `/profesionales/:id`: `ProfessionalProfilePage`
  - `*`: Página 404 genérica
- El componente `ProfessionalProfilePage` obtiene el parámetro `:id` mediante `useParams<{ id: string }>()`.
- La navegación hacia atrás utiliza `useNavigate()` con `navigate(-1)` o fallback a `/`.

### Rationale
- **Estándar de la industria y escalabilidad**: `react-router-dom` es el estándar en ecosistemas React SPA. Permite deep linking, bookmarking y navegación natural con botones de retroceso/avance del navegador.
- **Preparación para futuras historias**: Habilita el anidamiento de rutas protegidas y subrutas para las próximas historias de usuario (cotizaciones, contratación, perfil privado).

### Alternativas Consideradas
- **Enrutamiento por estado en memoria (`useState`)**: *Rechazado* porque rompe el deep linking, no permite compartir URLs de profesionales y degrada la experiencia de navegación del usuario.

---

## 2. Iconografía y Elementos Visuales

### Contexto
El perfil requiere renderizar estrellas de reputación, credenciales y estado de carga, íconos de oficios, fecha/reloj, y controles de navegación.

### Decisión
Utilizar **`lucide-react`**:
- `Star` (renderizado dinámico con fill para estrellas llenas/vacías y medias).
- `ShieldCheck` (ícono genérico para credenciales de tipo matrícula, sin connotación de verificación).
- `FileCheck` (para declaraciones juradas de experiencia).
- `Wrench`, `Flame`, `Zap`, `Hammer` (para oficios fallback en caso de no poseer SVG en CDN).
- `ArrowLeft` (botón de regreso).
- `RefreshCw` (botón de reintento ante errores de red).
- `Image` / `FolderX` (estados vacíos de portfolio).
- `MessageSquareOff` (estado vacío sin reseñas).

### Rationale
- Provee un set de íconos SVG livianos, consistentes, accesibles y configurables con clases de Tailwind CSS sin penalizar el tamaño del bundle.

---

## 3. Arquitectura del Hook y Capa de Servicios

### Contexto
De acuerdo con el Principio Constitucional I (*Component & Service Separation*), los componentes de interfaz nunca deben realizar llamadas HTTP directas ni gestionar interceptores de red.

### Decisión
1. **Servicio (`src/services/professionalService.ts`)**:
   - Expone la función `getProfessionalProfile(id: string): Promise<ProfessionalProfileResponse>`.
   - Utiliza la instancia preconfigurada de Axios `src/services/apiClient.ts` que consume `VITE_API_BASE_URL`.
   - Mapea y tipa la respuesta contra las interfaces de `src/types/professional.ts`.
2. **Hook personalizado (`src/hooks/useProfessionalProfile.ts`)**:
   - Gestiona el ciclo de vida de la petición: `data`, `isLoading`, `error`, `isNotFound`, y función `refetch`.
   - Valida el formato UUID en el cliente antes de disparar la petición. Si el UUID es inválido, marca inmediatamente `isNotFound = true` sin consultar innecesariamente al servidor (cumpliendo con el Principio III: validación en cliente).

### Rationale
- Separa de forma estricta las responsabilidades de UI, estado asíncrono y red.
- Facilita el testing unitario y de componentes con mocks simples de `useProfessionalProfile`.

---

## 4. Estrategia de Estados de Carga y Manejo de Errores

### Contexto
La interfaz debe brindar una percepción de velocidad óptima (SC-001) y resiliencia ante errores (SC-003).

### Decisión
1. **Skeleton Loaders (`ProfileSkeleton.tsx`)**:
   - En lugar de un spinner genérico centrado, se despliega una estructura de esqueleto que reproduce exactamente la disposición visual final (avatar redondo animado, badges pulsantes, tarjetas de credenciales y cuadrícula de portfolio vacía con efecto pulse de Tailwind).
2. **Detección y bifurcación de errores (`ProfileErrorView.tsx`)**:
   - **404 Not Found**: Identificador inexistente o profesional inactivo. Se muestra mensaje "Profesional no encontrado" y botón para explorar otros profesionales.
   - **Error de Red / 500**: Falla de conexión con el backend o servidor caído. Se muestra advertencia amigable con botón "Reintentar" que invoca `refetch()`.

### Rationale
- Mejora drásticamente la métrica First Meaningful Paint percibida por el usuario y previene cambios bruscos de maquetación (Cumulative Layout Shift - CLS).

---

## 5. Paridad Estricta con el Backend AlToque (Principio Constitucional II)

### Contexto
El backend de AlToque define la especificación OpenAPI 3.0 en `31-ver-perfil-profesional` exponiendo el endpoint `GET /api/professionals/{id}`.

### Decisión
Definir las interfaces TypeScript en `src/types/professional.ts` respetando de forma 100% idéntica los nombres de campos (camelCase) y tipos definidos en `ProfessionalProfileResponse`:
- `id`: string (UUID)
- `fullName`: string
- `profileImageUrl`: string | null
- `trades`: Trade[]
- `specialties`: Specialty[]
- `credentials`: Credential[]
- `ratingSummary`: RatingSummary (`averageRating: number | null`, `totalReviews: number`, `hasReviews: boolean`)
- `recentReviews`: Review[]
- `portfolio`: PortfolioItem[]

Se prohíbe taxativamente el uso de `any`.

---

## 6. Modularización de Componentes de Presentación

### Estructura de componentes recomendada:
```text
src/components/profile/
├── ProfileHeader.tsx        # Avatar, nombre, oficios y badges
├── SpecialtiesList.tsx      # Lista de especialidades agrupadas por oficio
├── CredentialsCard.tsx      # Credenciales declaradas (matrícula y declaración jurada)
├── RatingSummaryCard.tsx    # Resumen numérico de estrellas y distribución
├── ReviewsList.tsx          # Lista cronológica de reseñas y estado sin reseñas
├── ReviewCard.tsx           # Tarjeta individual de reseña
├── PortfolioGallery.tsx     # Cuadrícula de fotos con modal/lightbox
├── ProfileSkeleton.tsx      # Skeleton loader de carga
└── ProfileErrorView.tsx     # Manejo de error 404 / 500 / reintento
```

---

## 7. Sistema de Diseño y Tokens UI (`docs/ui-reference/base.html`)

### Contexto
El repositorio cuenta con una maqueta de referencia completa en `docs/ui-reference/base.html` que define la identidad visual de AlToque (tipografías, escala cromática, bordes y componentes de profesionales).

### Decisión
Alinear todos los componentes visuales de la US 31 con las directivas de estilo de `base.html`:
1. **Tipografía**:
   - `Poppins` (`font-heading`): Títulos (`h1`, `h2`), nombre del profesional y logotipo.
   - `Figtree` (`font-sans`): Textos de cuerpo, especialidades, reseñas y descripciones.
2. **Tokens de Color**:
   - Primario / Profesional: `bg-brand-blue` (`#035C97`), `hover:bg-brand-blue-dark` (`#024A7A`).
   - Verificación / Éxito: `text-brand-green-dark` (`#11663F`) sobre badge `bg-brand-green-tint` (`#E6F4EC`).
   - Fondos y Superficies: `bg-white` para tarjetas (`--card`), `bg-brand-ice` (`#F1F6FB`) para secciones contenedoras.
   - Bordes y Líneas: `border-brand-line` (`#E2E9F0`).
   - Textos: `text-brand-ink` (`#2B3137`) principal, `text-brand-muted` (`#5C6670`) secundario.
3. **Formas y Componentes**:
   - **Tarjetas (`.pro`, tarjetas de credenciales, reviews)**: `rounded-card` (`border-radius: 18px`), borde fino `border-brand-line` y relleno espacioso.
   - **Botones (`.btn`)**: `rounded-full` (píldora), padding `py-3 px-6`, texto en negrita.
   - **Avatares (`.av`)**: Círculo con fondo `bg-brand-blue` y tipografía blanca para iniciales, o imagen redonda con borde sutil.
   - **Estrellas (`.stars`)**: Estrellas en color `brand-green-dark` (`#11663F`) o ámbar con nota numérica y total en `text-brand-muted`.

