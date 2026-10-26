# Research: Implementación de Términos y Condiciones y Validación en Registros

**Feature**: [spec.md](./spec.md) | **Date**: 2026-10-26

## 1. Ruta y Presentación de la Vista Legal (`/terminos-y-condiciones`)

### Contexto
Se requiere una vista dedicada accesible tanto para usuarios anónimos como autenticados, donde se exponga el texto legal de la plataforma AlToque con legibilidad óptima y navegación clara.

### Decisión
- **Ruta**: Definir `TERMS_AND_CONDITIONS_PATH = '/terminos-y-condiciones'` en `src/constants/routes.ts` y añadir la ruta pública en `App.tsx` (`AppRoutes`).
- **Página**: Crear `src/pages/TermsAndConditionsPage.tsx`.
- **Estructura del contenido legal**:
  1. *Introducción y Aceptación de las Normas*: Alcance de la plataforma AlToque como intermediario digital de contacto.
  2. *Uso de la Plataforma y Cuentas*: Requisitos de edad, veracidad de los datos registrados (DNI, datos de contacto) y responsabilidad sobre las credenciales de acceso.
  3. *Relación Contractual entre Clientes y Profesionales*: AlToque es una plataforma de vinculación; la contratación, ejecución del servicio de oficio y presupuestos acordados corresponden exclusivamente a la relación directa entre el cliente y el profesional.
  4. *Tratamiento y Protección de Datos Personales*: Cumplimiento con principios de confidencialidad, uso exclusivo de datos para la prestación del servicio y derechos del titular.
  5. *Deslinde y Limitación de Responsabilidad*: Exención de responsabilidad por daños derivados de trabajos prestados directamente por profesionales independientes o cancelaciones imprevistas.
  6. *Modificaciones y Jurisdicción*: Derecho de actualización periódica y marco legal aplicable.
- **Diseño UI / Constitución**: Utilizar `font-heading` (`Poppins`) para títulos de secciones, `font-figtree` para el cuerpo del texto, contenedor centrado `max-w-4xl`, fondo claro, contrastes accesibles y espaciado consistente con los tokens de diseño institucional (`--ink`, `--muted`, `--brand-blue`, `--line`).

### Alternativas Consideradas
- *Modal / Pop-up flotante*: Descartado porque impide la indexación/navegación directa por URL pública (`/terminos-y-condiciones`) y es incómodo para lectura de textos extensos en dispositivos móviles.
- *Documento PDF externo*: Descartado por accesibilidad reducida, tiempos de carga y desalineación con la experiencia SPA del usuario.

---

## 2. Casilla de Verificación en Formularios de Registro

### Contexto
Los formularios de registro para Clientes (`ClientRegisterPage` / `ClientRegisterForm`) y Profesionales (`ProfessionalRegisterPage` / `ProfessionalRegistrationFlow` -> `ProfessionalDeclarationStep`) deben requerir la aceptación obligatoria de los Términos y Condiciones antes de permitir el envío.

### Decisión
- **Componente**: Crear un componente reutilizable `TermsCheckbox` (`src/components/auth/TermsCheckbox.tsx`) o integrarlo de forma estándar con el markup corporativo (`<label className="showpw">` o `<label className="terms-checkbox">`) con checkbox accesible y enlace estilizado.
- **Enlace**: El texto "Términos y Condiciones" debe ser un enlace `<Link to={TERMS_AND_CONDITIONS_PATH} target="_blank" rel="noopener noreferrer">` para abrir en nueva pestaña.
- **Validación de Estado**:
  - En `ClientRegisterForm.tsx`: Agregar estado `termsAccepted: boolean` (inicial `false`).
  - La propiedad `disabled` del botón "Crear cuenta" incluirá `|| !termsAccepted`.
  - En `ProfessionalDeclarationStep.tsx`: Agregar estado `termsAccepted: boolean` (inicial `false`) y requerir tanto `accepted` (declaración jurada de oficios) como `termsAccepted` (términos y condiciones) para habilitar el botón de envío.

### Razón
El uso de `target="_blank"` con `rel="noopener noreferrer"` permite que el usuario abra y lea los términos sin recargar ni salir de la página del formulario, garantizando 0% de pérdida de los datos completados (nombre, correo, contraseña, DNI, oficios seleccionados).

### Alternativas Consideradas
- *Validar la aceptación solo al hacer submit con un mensaje de error*: Descartado porque la especificación exige taxativamente que el botón de envío permanezca deshabilitado hasta que la casilla esté marcada, ofreciendo feedback proactivo al usuario.

---

## 3. Integración en Pies de Página (Footer Público y Privado)

### Contexto
El enlace a "Términos y Condiciones" debe estar accesible tanto en la página pública de inicio como en el panel privado (`/dashboard`).

### Decisión
- **Footer Público**: Actualizar `src/components/layout/Footer.tsx` para incluir el enlace a `/terminos-y-condiciones` con estilos consistentes (`text-brand-muted hover:text-brand-blue hover:underline text-sm`).
- **Footer Privado**: Incorporar `<Footer />` en `DashboardLayout.tsx` al final del contenedor de contenido principal `<main>` con scroll, asegurando que cuando el usuario esté en el panel privado pueda desplazarse al final y consultar el pie de página con el enlace legal.

### Razón
Reutiliza el mismo componente semántico `Footer.tsx` en ambos contextos sin duplicar código ni estilos.

---

## 4. Estrategia de Pruebas Automatizadas

### Decisión
- **Pruebas de Componentes / Integración (Vitest + React Testing Library)**:
  1. `src/pages/TermsAndConditionsPage.test.tsx`: Verifica que la página cargue, contenga los encabezados principales y el contenido legal esperado.
  2. `src/components/auth/ClientRegisterForm.test.tsx` y `src/pages/ClientRegisterPage.test.tsx`:
     - Verifica presencia de la casilla de Términos y Condiciones y su enlace con `target="_blank"`.
     - Verifica que el botón de registro permanezca deshabilitado con campos válidos si la casilla no está marcada.
     - Verifica que al marcar la casilla el botón se habilite, y al desmarcarla se deshabilite inmediatamente.
  3. `src/components/auth/professional/ProfessionalDeclarationStep.test.tsx`:
     - Verifica presencia de la casilla de Términos y Condiciones.
     - Verifica el bloqueo del botón de envío si no se aceptan los términos.
  4. `src/components/layout/Footer.test.tsx`:
     - Verifica que el pie de página contenga el enlace con destino a `/terminos-y-condiciones`.
