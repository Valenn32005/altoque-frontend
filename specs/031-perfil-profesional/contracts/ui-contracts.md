# UI & Service Contracts: Visualización del Perfil del Profesional (US 31)

Este documento define los contratos de TypeScript para la capa de servicios, hooks y componentes de interfaz gráfica, asegurando el cumplimiento de la Constitución del Frontend de AlToque.

---

## 1. Service Layer Contract (`src/services/professionalService.ts`)

```typescript
import { ProfessionalProfile } from '../types/professional';

export interface IProfessionalService {
  /**
   * Obtiene la ficha pública completa de un profesional a través de su UUID.
   * Lanza error HTTP con status 404 si el profesional no existe o no está activo.
   */
  getProfessionalProfile(id: string): Promise<ProfessionalProfile>;
}
```

Implementación esperada en `src/services/professionalService.ts`:
- Consumo de `apiClient.get<ProfessionalProfile>(`/api/professionals/${id}`)`.
- Desempaquetado seguro de `response.data`.

---

## 2. Hook Contract (`src/hooks/useProfessionalProfile.ts`)

```typescript
import { ProfessionalProfile } from '../types/professional';

export interface UseProfessionalProfileOptions {
  autoFetch?: boolean;
}

export interface UseProfessionalProfileReturn {
  profile: ProfessionalProfile | null;
  isLoading: boolean;
  error: {
    type: 'NOT_FOUND' | 'NETWORK_ERROR' | 'INVALID_UUID' | 'SERVER_ERROR';
    message: string;
    status?: number;
  } | null;
  refetch: () => Promise<void>;
}

export type UseProfessionalProfile = (
  id: string | undefined,
  options?: UseProfessionalProfileOptions
) => UseProfessionalProfileReturn;
```

---

## 3. UI Component Props Contracts (`src/components/profile/*`)

### 3.1 `ProfileHeaderProps`
```typescript
export interface ProfileHeaderProps {
  fullName: string;
  profileImageUrl: string | null;
  trades: readonly Trade[];
  ratingSummary: RatingSummary;
  onContactClick?: () => void;
  onBackClick?: () => void;
}
```

### 3.2 `SpecialtiesListProps`
```typescript
export interface SpecialtiesListProps {
  specialties: readonly Specialty[];
}
```

### 3.3 `CredentialsCardProps`
```typescript
export interface CredentialsCardProps {
  credentials: readonly Credential[];
}
```

### 3.4 `RatingSummaryCardProps`
```typescript
export interface RatingSummaryCardProps {
  ratingSummary: RatingSummary;
}
```

### 3.5 `ReviewsListProps`
```typescript
export interface ReviewsListProps {
  reviews: readonly Review[];
  ratingSummary: RatingSummary;
}
```

### 3.6 `ReviewCardProps`
```typescript
export interface ReviewCardProps {
  review: Review;
}
```

### 3.7 `PortfolioGalleryProps`
```typescript
export interface PortfolioGalleryProps {
  portfolio: readonly PortfolioItem[];
}
```

### 3.8 `ProfileSkeletonProps`
```typescript
export interface ProfileSkeletonProps {
  className?: string;
}
```

### 3.9 `ProfileErrorViewProps`
```typescript
export interface ProfileErrorViewProps {
  errorType: 'NOT_FOUND' | 'NETWORK_ERROR' | 'INVALID_UUID' | 'SERVER_ERROR';
  errorMessage?: string;
  onRetry?: () => void;
  onBack?: () => void;
}
```
