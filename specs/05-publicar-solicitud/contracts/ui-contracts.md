# UI & Service Contracts: Crear Solicitud de Servicio (US 5)

Este documento define los contratos de TypeScript para la capa de servicios, hooks y componentes de interfaz, alineados con la Constitución del Frontend de AlToque (UI → hook → service → `apiClient`).

---

## 1. Types (`src/types/solicitud.ts`)

```typescript
export interface ServiceRequestPhoto {
  readonly id: string;
  readonly imageUrl: string;
  readonly displayOrder: number;
}

export interface ServiceRequest {
  readonly id: number;
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly tradeName: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly status: ServiceRequestStatus;
  readonly photos: readonly ServiceRequestPhoto[];
  readonly createdAt: string;
  readonly cancelReason: ServiceRequestCancelReason | null;
  readonly cancelledAt: string | null;
}

export interface CreateServiceRequestRequest {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
}
```

---

## 2. Service Layer Contract (`src/services/solicitudService.ts`)

```typescript
export interface ISolicitudService {
  /** POST /api/v1/clients/me/service-requests (multipart, timeout 120 s). */
  create(input: CreateServiceRequestRequest): Promise<ServiceRequest>;
  /** US 17: listado propio, más recientes primero. */
  listMy(): Promise<readonly ServiceRequest[]>;
  /** US 17: detalle propio para precargar la edición. */
  getMy(id: number): Promise<ServiceRequest>;
  /** US 17: edición multipart; `photos: null` conserva la galería. */
  update(id: number, input: UpdateServiceRequestRequest): Promise<ServiceRequest>;
  /** US 18: cancelación JSON con motivo predefinido. */
  cancel(id: number, reason: ServiceRequestCancelReason): Promise<ServiceRequest>;
}
```

- `create` arma el `FormData` con `title`, `description`, `service_location`, `availability`; agrega `trade_code` solo si tiene texto y cada foto con la clave `photos`.
- `Content-Type: multipart/form-data`; errores traducidos a `ServiceRequestApiError` (códigos por HTTP y prioridad del `message` del cuerpo de error).

---

## 3. Hook Contract (`src/hooks/useCreateSolicitud.ts`)

```typescript
export function useCreateSolicitud(): UseCreateSolicitudReturn;
// expone estado { status, data, error } y create(input);
// bloquea el doble envío con isSubmittingRef mientras la petición está en curso.
```

---

## 4. Validaciones compartidas (`src/utils/solicitudValidation.ts`)

```typescript
export const MAX_TITLE_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 500;
export const MAX_LOCATION_LENGTH = 255;
export const MAX_AVAILABILITY_LENGTH = 255;
export const MAX_REQUEST_PHOTOS = 5;
export const MAX_TOTAL_REQUEST_PHOTOS_BYTES = 30 * 1024 * 1024;
export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const;

export function validateRequiredText(value, maxLength, label, gender?): SolicitudValidationResult;
export function validateSolicitudFiles(files: readonly File[]): SolicitudValidationResult;
// códigos: REQUIRED | TEXT_TOO_LONG | INVALID_FORMAT | EMPTY_FILE | FILE_TOO_LARGE | LIMIT_REACHED
```

---

## 5. Componente (`src/components/solicitudes/SolicitudForm.tsx`)

```typescript
export interface SolicitudFormValues {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
  /** US 17: true si el usuario reemplazó el conjunto adjunto de fotos. */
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
  readonly existingPhotos?: readonly ServiceRequestPhoto[]; // US 17
  readonly trades: readonly { code: string; name: string }[];
  readonly tradesStatus: 'loading' | 'success' | 'empty' | 'error';
  readonly tradesError?: string | null;
  readonly onReloadTrades?: () => void;
  readonly onSubmit: (values: SolicitudFormValues) => Promise<void>;
}
```

- Preview local de fotos (`URL.createObjectURL` con revocación al desmontar y al reemplazar), límites de `validateSolicitudFiles` y mensajes inline por campo.
- Oficio desde catálogo existente (`useTradesCatalog` → `GET /api/v1/trades`, compartido con el registro); la página inyecta `trades`, estado y error.
- Estilos con tokens del sistema (Tailwind `brand-*`, `rounded-card`, `font-heading`).

---

## 6. Página (`src/pages/NewSolicitudPage.tsx`)

```typescript
// Ruta protegida /solicitudes/nueva bajo DashboardLayout.
// Estados: form (default) -> success (pantalla "¡Solicitud publicada!"
// con links data-testid="see-my-requests" y back-to-dashboard).
```

---

## 7. Tests (Vitest + React Testing Library)

- `src/services/solicitudService.test.ts`: multipart exacto, `trade_code` vacío omitido, mapeo de errores por HTTP.
- `src/utils/solicitudValidation.test.ts`: obligatorios, límites, formatos y peso total.
- `src/hooks/useCreateSolicitud.test.ts`: éxito, error y bloqueo de doble envío.
- `src/pages/NewSolicitudPage.test.tsx`: render, validación, éxito y errores.
