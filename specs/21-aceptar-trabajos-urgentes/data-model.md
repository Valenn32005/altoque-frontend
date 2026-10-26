# Data Model: Configuración de Disponibilidad para Trabajos Urgentes (US 21)

## Entidades Principales

### 1. ProfessionalAvailability (Estado de Disponibilidad)

Representa el estado operativo de disponibilidad del profesional para recibir solicitudes de urgencia en la plataforma.

| Campo | Tipo | Requerido | Descripción | Reglas de Validación |
| :--- | :--- | :---: | :--- | :--- |
| `active` | `boolean` | Sí | Bandera que habilita o inhabilita la recepción de solicitudes urgentes | Solo admite valores booleanos (`true` / `false`) |
| `statusLabel` | `string` | Sí (Derivado UI) | Texto mostrado en la insignia de estado | "Activo · Recibís urgentes" cuando `active === true`; "Inactivo · No recibís urgentes" cuando `active === false` |
| `statusBadgeVariant` | `'active' \| 'inactive'` | Sí (Derivado UI) | Estilo visual del badge de estado | `'active'` (verde/emerald) o `'inactive'` (gris/slate) |

---

### 2. DTOs de Comunicación con el Backend

#### Request: `UpdateProfessionalProfileRequest` (Subset para Disponibilidad)

Payload enviado en `PATCH /api/v1/professionals/me/profile`.

```typescript
export interface UpdateProfessionalAvailabilityPayload {
  readonly active: boolean;
}
```

- **Serialización**: JSON.
- **Validaciones**:
  - `active` debe ser de tipo booleano explícito.
  - No nulo ni indefinido al despachar la actualización.

#### Response: `ProfessionalProfileOwnResponse`

DTO devuelto por `GET /api/v1/professionals/me/profile` y `PATCH /api/v1/professionals/me/profile`.

```typescript
export interface ProfessionalProfileOwnResponse {
  readonly id: string;
  readonly fullName: string;
  readonly profileImageUrl: string | null;
  readonly phone?: string | null;
  readonly active: boolean;
  readonly coverageZone?: string | null;
  readonly trades: readonly Trade[];
  readonly specialties: readonly Specialty[];
  readonly credentials: readonly Credential[];
  readonly ratingSummary: RatingSummary;
  readonly recentReviews: readonly Review[];
  readonly portfolio: readonly PortfolioWork[];
}
```

---

### 3. Máquina de Estados de la UI (Transiciones de Disponibilidad)

```mermaid
stateDiagram-v2
    [*] --> Inactivo: Carga inicial (active = false)
    [*] --> Activo: Carga inicial (active = true)

    Inactivo --> Actualizando: Click en Switch (activar)
    Actualizando --> Activo: Respuesta 200 OK del backend
    Actualizando --> Inactivo: Error de red o servidor (Rollback)

    Activo --> ActualizandoDesactivacion: Click en Switch (desactivar)
    ActualizandoDesactivacion --> Inactivo: Respuesta 200 OK del backend
    ActualizandoDesactivacion --> Activo: Error de red o servidor (Rollback)
```

#### Reglas de Transición

1. **Estado Inicial**: Obtenido mediante `GET /api/v1/professionals/me/profile`.
2. **Durante la Transición (`Actualizando`)**:
   - El interruptor queda bloqueado contra nuevas pulsaciones (`disabled: true`).
   - Se muestra retroalimentación visual de procesamiento.
3. **Éxito en Activación**:
   - `active` pasa a `true`.
   - Se despliega el banner de bienvenida / confirmación verde: *"¡Listo, te activaste para trabajos urgentes!"*.
   - La insignia cambia a *"Activo · Recibís urgentes"*.
4. **Éxito en Desactivación**:
   - `active` pasa a `false`.
   - Se remueve el banner verde de bienvenida.
   - La insignia cambia a *"Inactivo · No recibís urgentes"*.
5. **Error en Transición**:
   - Se ejecuta rollback automático al valor previo de `active`.
   - Se presenta una alerta de error visible al usuario con el motivo del fallo o mensaje genérico de reintento.
