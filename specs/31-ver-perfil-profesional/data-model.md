# Data Model: Visualización del Perfil del Profesional (US 31)

Este documento define las entidades, modelos de datos TypeScript, DTOs de comunicación con el backend y modelos de estado de interfaz para la vista de perfil de profesional de AlToque.

---

## 1. Backend DTO Interfaces (`src/types/professional.ts`)

En estricto cumplimiento del **Principio Constitucional II** (*Strict Type Safety & Backend DTO Parity*), las interfaces TypeScript replican de forma fiel el esquema JSON de respuesta del backend (`ProfessionalProfileResponse`).

### 1.1 Modelo Principal: `ProfessionalProfile`

```typescript
export interface ProfessionalProfile {
  readonly id: string; // Formato UUID v4
  readonly fullName: string;
  readonly profileImageUrl: string | null;
  readonly trades: readonly Trade[];
  readonly specialties: readonly Specialty[];
  readonly credentials: readonly Credential[];
  readonly ratingSummary: RatingSummary;
  readonly recentReviews: readonly Review[];
  readonly portfolio: readonly PortfolioItem[];
}
```

### 1.2 Sub-entidades y DTOs

#### Trade (Oficio)
```typescript
export interface Trade {
  readonly id: string; // UUID v4
  readonly name: string; // Ej: "Gasista Matriculado", "Plomería", "Electricidad"
  readonly iconUrl?: string | null;
}
```

#### Specialty (Especialidad)
```typescript
export interface Specialty {
  readonly id: string; // UUID v4
  readonly tradeName: string; // Nombre del oficio al que pertenece
  readonly name: string; // Ej: "Instalación y calibración de calderas"
}
```

#### Credential (Credencial y Validación)
```typescript
export type CredentialType = 'OFFICIAL_LICENSE' | 'SWORN_STATEMENT';

export interface Credential {
  readonly id: string; // UUID v4
  readonly type: CredentialType;
  readonly title: string; // Ej: "Matrícula Nacional Gasista de 1ra Categoría"
  readonly issuer: string; // Ej: "ENARGAS", "Plataforma AlToque"
  readonly licenseNumber?: string | null; // Ej: "MN-48291" (null para declaración jurada)
  readonly isVerified: boolean; // Indica si la matrícula fue contrastada y validada
}
```

#### RatingSummary (Resumen de Reputación)
```typescript
export interface RatingSummary {
  readonly averageRating: number | null; // Rango: 1.0 a 5.0 (redondeado a 1 decimal), o null si no tiene reseñas
  readonly totalReviews: number; // Conteo entero >= 0
  readonly hasReviews: boolean; // true si totalReviews > 0
}
```

#### Review (Reseña de Cliente)
```typescript
export interface Review {
  readonly id: string; // UUID v4
  readonly clientName: string; // Nombre o inicial pública del cliente (ej. "Gonzalo P.")
  readonly rating: number; // Entero de 1 a 5
  readonly comment: string; // Texto descriptivo de la opinión
  readonly serviceContext: string; // Título o descripción del trabajo efectuado
  readonly createdAt: string; // Timestamp ISO 8601
}
```

#### PortfolioItem (Elemento de Galería de Trabajos)
```typescript
export interface PortfolioItem {
  readonly id: string; // UUID v4
  readonly title: string; // Título de la obra o reparación
  readonly description?: string | null; // Detalle opcional del proyecto realizado
  readonly imageUrl: string; // URL pública en CDN
  readonly uploadedAt: string; // Timestamp ISO 8601
}
```

---

## 2. Modelos de Estado de UI (`UI State Models`)

### 2.1 Hook State: `ProfessionalProfileState`

Representa el estado reactivo gestionado por el hook `useProfessionalProfile`:

```typescript
export type ProfileFetchErrorType = 'NOT_FOUND' | 'NETWORK_ERROR' | 'INVALID_UUID' | 'SERVER_ERROR';

export interface ProfileFetchError {
  readonly type: ProfileFetchErrorType;
  readonly message: string;
  readonly status?: number;
}

export interface UseProfessionalProfileResult {
  readonly profile: ProfessionalProfile | null;
  readonly isLoading: boolean;
  readonly error: ProfileFetchError | null;
  readonly refetch: () => Promise<void>;
}
```

---

## 3. Reglas de Validación y Transformación en Cliente

1. **Validación de Identificador (UUID)**:
   - Regex: `/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i`
   - Se acepta cualquier UUID con formato canónico (no solo versión 4), para mantener paridad con `UUID.fromString` del backend y con los identificadores del seed de desarrollo (`a1b2c3d4-e5f6-7890-abcd-ef1234567890`, `bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb`).
   - Si no cumple el formato, no se efectúa la petición de red y se establece error `INVALID_UUID`.
2. **Formateo de Calificación**:
   - Si `ratingSummary.hasReviews === false` o `averageRating === null`, se expone la etiqueta "Sin calificaciones registradas".
   - Si `averageRating !== null`, se formatea a 1 decimal (ej. `4.8`).
3. **Truncamiento de Comentarios Largos**:
   - Comentarios con longitud mayor a 240 caracteres disponen de flag de expansión local (`isExpanded: boolean`).
**Validación de Credenciales Declaradas**:
   - Las credenciales se presentan como datos declarados por el profesional; `isVerified` no genera etiquetas de verificación en la UI.
