# UI & Service Contracts: Editar Solicitud Activa (US 17)

Contratos de TypeScript de la capa de servicios, hooks y componentes para la edición de solicitudes activas del cliente.

---

## 1. Service Layer Contract (`src/services/solicitudService.ts`)

```typescript
export interface ISolicitudService {
  /** GET /api/v1/clients/me/service-requests — listado más recientes primero. */
  listMy(): Promise<readonly ServiceRequest[]>;
  /** GET /api/v1/clients/me/service-requests/{id} — detalle para precargar. */
  getMy(id: number): Promise<ServiceRequest>;
  /** PATCH /api/v1/clients/me/service-requests/{id} — multipart.
   *  `photos: null` conserva las fotos actuales; una lista reemplaza el conjunto. */
  update(id: number, input: UpdateServiceRequestRequest): Promise<ServiceRequest>;
}
```

- `update` arma el `FormData` con `title`, `description`, `service_location`, `availability`; `trade_code` solo si tiene texto; `photos` solo si `input.photos !== null`.
- Errores mapeados a `ServiceRequestApiError` con el mismo catálogo de códigos de la creación.

## 2. Types (`src/types/solicitud.ts`)

```typescript
export interface UpdateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[] | null;
}
```

## 3. Regla de estados (`src/utils/solicitudStatus.ts`)

```typescript
export const NON_EDITABLE_STATUSES: readonly ServiceRequestStatus[] = ['HIRED', 'COMPLETED', 'CANCELLED'];
export function isEditableStatus(status: ServiceRequestStatus): boolean;
export const STATUS_LABELS: Record<ServiceRequestStatus, string>;  // "Abierta", "En cotización", ...
export const STATUS_BADGE_STYLES: Record<ServiceRequestStatus, string>;  // clases Tailwind del badge
```

## 4. Hooks

```typescript
// src/hooks/useMisSolicitudes.ts — listado con estados loading/error/success + refresco.
export function useMisSolicitudes(): UseMisSolicitudesReturn;

// src/hooks/useSolicitudDetail.ts — carga del detalle por id para precargar el formulario.
export function useSolicitudDetail(id: number): UseSolicitudDetailReturn;

// src/hooks/useUpdateSolicitud.ts — envío de la edición con bloqueo de doble envío (isSubmittingRef).
export function useUpdateSolicitud(id: number): UseUpdateSolicitudReturn;
```

## 5. Componentes

```typescript
// src/components/solicitudes/SolicitudForm.tsx (creación y edición)
export interface SolicitudFormValues {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
  readonly photosChanged: boolean;
}

export interface SolicitudFormProps {
  readonly isSubmitting: boolean;
  readonly submitLabel: string;
  readonly submittingLabel: string;
  readonly apiError?: string | null;
  readonly initialValues?: {
    readonly title?: string;
    readonly description?: string;
    readonly tradeCode?: string | null;
    readonly serviceLocation?: string;
    readonly availability?: string;
  };
  readonly existingPhotos?: readonly ServiceRequestPhoto[];
  readonly trades: readonly { code: string; name: string }[];
  readonly tradesStatus: 'loading' | 'success' | 'empty' | 'error';
  readonly tradesError?: string | null;
  readonly onReloadTrades?: () => void;
  readonly onSubmit: (values: SolicitudFormValues) => Promise<void>;
}
```

- `EditSolicitudPage` pasa `initialValues` y `existingPhotos`; el formulario expone `photosChanged` para decidir entre conservar (`null`) o reemplazar la galería.
- Mismas validaciones que la creación; las fotos actuales solo se muestran como referencia (no se eliminan individualmente).

```typescript
// src/pages/MisSolicitudesPage.tsx
// - Listado más recientes primero con badge de estado, oficio, ubicación,
//   fecha "Publicada el ..." y cantidad de fotos.
// - Acción Editar conecta a `/solicitudes/{id}/editar` solo si isEditableStatus.
// - data-testid="not-editable-hint" explica por qué una solicitud no es editable.
// - data-testid="my-solicitudes-cta" (Dashboard) y new-solicitud-link son las entradas.

// src/pages/EditSolicitudPage.tsx
// - Carga el detalle (useSolicitudDetail) y edita con useUpdateSolicitud.
// - data-testid="back-to-requests" para volver al listado; data-testid="cancel-edit" descarta.
```

## 6. Tests (Vitest + React Testing Library)

- `src/services/solicitudService.test.ts`: listado, detalle, edición multipart (campo `photos` omitido cuando `null`), errores 400/401/403/404/409/413/red.
- `src/hooks/useUpdateSolicitud.test.ts`, `useMisSolicitudes.test.ts`: estados y bloqueo de doble envío.
- `src/pages/EditSolicitudPage.test.tsx`: precarga, envío exitoso, 409.
- `src/pages/MisSolicitudesPage.test.tsx`: orden, badges, acciones según estado.
