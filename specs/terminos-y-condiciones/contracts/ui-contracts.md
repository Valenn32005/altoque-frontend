# UI & Interface Contracts: Términos y Condiciones

**Feature**: [spec.md](../spec.md) | **Date**: 2026-10-26

## 1. Contrato de Rutas y Navegación

### Constantes de Rutas (`src/constants/routes.ts`)
```typescript
/** Ruta pública a la vista de Términos y Condiciones */
export const TERMS_AND_CONDITIONS_PATH = '/terminos-y-condiciones';
```

### Configuración de Enrutador (`src/App.tsx`)
```tsx
<Route path={TERMS_AND_CONDITIONS_PATH} element={<TermsAndConditionsPage />} />
```
- **Acceso**: Público (no requiere estar autenticado).
- **Comportamiento**: Si un usuario autenticado accede a esta ruta, la visualiza normalmente sin ser redirigido ni cerrar su sesión.

---

## 2. Contratos de Componentes

### Componente `TermsAndConditionsPage` (`src/pages/TermsAndConditionsPage.tsx`)
Vista dedicada con la presentación legal estructurada.

```typescript
export function TermsAndConditionsPage(): JSX.Element;
```

**Estructura Semántica y Accesibilidad**:
- Contenedor principal: `<article className="mx-auto max-w-4xl py-8 px-4 text-brand-ink">`
- Encabezado: `<h1 className="font-heading text-3xl font-bold text-brand-blue mb-4">Términos y Condiciones de Uso</h1>`
- Subtítulo informativo de fecha de última actualización: `<p className="text-sm text-brand-muted mb-8">Última actualización: 26 de octubre de 2026</p>`
- Secciones: `<section className="mb-6 space-y-3">` con `<h2>` (`font-heading text-xl font-bold text-slate-900`) y `<p>` (`font-figtree text-slate-700 leading-relaxed`).

---

### Componente Reutilizable `TermsCheckbox` (`src/components/auth/TermsCheckbox.tsx`)
Casilla de verificación para aceptación de términos con hipervínculo en nueva pestaña.

```typescript
export interface TermsCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  id?: string;
  error?: string;
}

export function TermsCheckbox(props: TermsCheckboxProps): JSX.Element;
```

**Especificación de Marcado**:
```tsx
<div className="terms-checkbox-container">
  <label className="showpw flex items-center gap-2 cursor-pointer select-none">
    <input
      id={id}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      disabled={disabled}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
    />
    <span className="text-sm text-brand-ink">
      Acepto los{' '}
      <Link
        to={TERMS_AND_CONDITIONS_PATH}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-brand-blue underline hover:text-brand-blue-dark"
      >
        Términos y Condiciones
      </Link>{' '}
      de AlToque
    </span>
  </label>
  {error && (
    <p id={`${id}-error`} className="err mt-1 text-xs text-brand-red" role="alert">
      {error}
    </p>
  )}
</div>
```

---

### Integración en `ClientRegisterForm` (`src/components/auth/ClientRegisterForm.tsx`)
- Se posiciona inmediatamente antes del botón `<button className="go" type="submit">`.
- Condición de deshabilitación del botón:
  ```typescript
  const isSubmitDisabled = isBusy || requiresGoogleReauth || !termsAccepted;
  ```

---

### Integración en `ProfessionalDeclarationStep` (`src/components/auth/professional/ProfessionalDeclarationStep.tsx`)
- Se posiciona junto a la aceptación de declaración jurada y antes de las acciones de envío.
- Condición de deshabilitación del botón:
  ```typescript
  const isSubmitDisabled = !accepted || !termsAccepted || isSubmitting || requiresGoogleReauth;
  ```

---

## 3. Contrato de Pie de Página (`src/components/layout/Footer.tsx`)

```tsx
export function Footer(): JSX.Element {
  return (
    <footer className="border-t border-brand-line bg-white py-7">
      <div className="mx-auto max-w-7xl px-4 text-sm text-brand-muted flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          AlToque · Del boca a boca a encontrar, al toque, quién te lo resuelve.
          {' '}Los perfiles, precios y distancias son de ejemplo.
        </div>
        <div>
          <Link
            to={TERMS_AND_CONDITIONS_PATH}
            className="text-brand-blue hover:text-brand-blue-dark hover:underline transition-colors"
          >
            Términos y Condiciones
          </Link>
        </div>
      </div>
    </footer>
  );
}
```

En `DashboardLayout.tsx`:
```tsx
<main className="flex-1 space-y-6 overflow-y-auto bg-brand-ice p-4 sm:p-6">
  {children}
  <Footer />
</main>
```
