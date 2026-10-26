# Feature Specification: Implementación de Términos y Condiciones y Validación en Registros

**Feature Branch**: `feature/terminos-y-condiciones`

**Created**: 2026-10-26

**Status**: Draft

**Input**: User description: "Resumen: Implementación de la vista de Términos y Condiciones, enlaces en pie de página y validación obligatoria en registros. Prioridad: Media. Descripción: Se requiere incorporar la documentación legal de la plataforma mediante una vista dedicada de Términos y Condiciones. Esta debe estar enlazada de forma accesible en los pies de página (público y privado) y ser de aceptación obligatoria mediante una casilla de verificación (checkbox) en los formularios de registro de Clientes y Profesionales. Criterios de Aceptación: Vista Dedicada (/terminos-y-condiciones): Debe existir la ruta pública /terminos-y-condiciones accesible para usuarios autenticados y no autenticados. Presentación clara y legible de las normas de uso, responsabilidades de los servicios, tratamiento de datos y deslinde de responsabilidad. Formularios de Registro (ClientRegisterPage y ProfessionalRegisterPage): Incluir una casilla de verificación obligatoria antes del botón de envío: [x] Acepto los Términos y Condiciones de AlToque. El texto 'Términos y Condiciones' debe ser un hipervínculo que abra la vista /terminos-y-condiciones en una nueva pestaña (target='_blank') para preservar los datos completados en el formulario. El botón de envío/registro debe permanecer deshabilitado hasta que la casilla esté marcada. Pies de Página de la Aplicación: Incluir el enlace a 'Términos y Condiciones' en el pie de página de la página de inicio pública y en el pie de página del panel privado (/dashboard). Subtareas / Tareas Técnicas: [ ] Crear la página TermsAndConditionsPage.tsx con la maquetación y contenido legal. [ ] Agregar el componente de casilla de verificación con enlace target='_blank' en ClientRegisterPage.tsx y ProfessionalRegisterPage.tsx. [ ] Agregar la validación en el estado de los formularios para bloquear el envío si no está aceptado. [ ] Incorporar el enlace en Footer.tsx (público y privado). [ ] Agregar pruebas de interfaz para verificar la habilitación del botón al marcar la casilla."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Aceptación Obligatoria en Formularios de Registro (Priority: P1)

Como nuevo usuario (cliente o profesional), debo aceptar explícitamente los Términos y Condiciones mediante una casilla de verificación antes de registrarme, pudiendo abrir el documento legal en una pestaña separada para no perder los datos ingresados en el formulario.

**Why this priority**: Es un requisito legal y funcional crítico para asegurar el consentimiento informado de todos los nuevos integrantes de la plataforma y evitar registros no autorizados o sin aceptación de normas.

**Independent Test**: En los formularios de registro de clientes y de profesionales, completar los campos requeridos con datos válidos y verificar que el botón de registro permanezca bloqueado/deshabilitado hasta marcar la casilla de Términos y Condiciones, y comprobar que el enlace abra la vista legal en una nueva pestaña sin limpiar el formulario.

**Acceptance Scenarios**:

1. **Given** que un nuevo cliente o profesional completa sus datos en el formulario de registro pero no marca la casilla de Términos y Condiciones, **When** visualiza el botón de registro, **Then** el botón se encuentra deshabilitado y no permite enviar el formulario.
2. **Given** que un nuevo cliente o profesional completa todos los campos requeridos válidos y marca la casilla "Acepto los Términos y Condiciones de AlToque", **When** se actualiza el estado del formulario, **Then** el botón de registro se habilita para permitir el envío.
3. **Given** que un usuario había marcado la casilla de aceptación y el botón estaba habilitado, **When** desmarca la casilla, **Then** el botón de registro vuelve a quedar deshabilitado de forma inmediata.
4. **Given** que un usuario se encuentra completando el formulario de registro y desea consultar las condiciones legales, **When** hace clic en el enlace "Términos y Condiciones" integrado en la etiqueta de la casilla, **Then** la página de Términos y Condiciones se abre en una nueva pestaña del navegador, preservando todos los campos completados en la pestaña del formulario.

---

### User Story 2 - Consulta de la Vista de Términos y Condiciones (Priority: P1)

Como visitante o usuario de la plataforma (autenticado o no autenticado), quiero acceder a una página dedicada de Términos y Condiciones en la ruta `/terminos-y-condiciones`, para consultar de manera comprensible y accesible las normas de uso, responsabilidades de los servicios, tratamiento de datos personales y limitaciones de responsabilidad de AlToque.

**Why this priority**: Proporciona el marco legal público y transparente necesario para operar el servicio y responder a los derechos de los usuarios.

**Independent Test**: Navegar directamente a `/terminos-y-condiciones` tanto sin sesión iniciada como con sesión de cliente o profesional, comprobando que el contenido legal estructurado se muestra completo, legible y sin bloqueos de acceso.

**Acceptance Scenarios**:

1. **Given** un visitante anónimo o un usuario autenticado, **When** navega directamente a la ruta `/terminos-y-condiciones`, **Then** visualiza la página de Términos y Condiciones con sus secciones completas de normas de uso, responsabilidades, privacidad de datos y deslinde de responsabilidad.
2. **Given** un usuario que consulta la vista de Términos y Condiciones desde un dispositivo móvil o de escritorio, **When** se desplaza a lo largo del documento, **Then** el contenido se visualiza con diseño responsivo, encabezados ordenados y tipografía clara.

---

### User Story 3 - Enlace Accesible en Pies de Página (Priority: P2)

Como usuario navegando por la aplicación pública o el panel privado, quiero disponer de un enlace accesible a los Términos y Condiciones en el pie de página, para poder consultar las políticas legales en cualquier momento de mi sesión.

**Why this priority**: Facilita la localización permanente del marco legal desde cualquier pantalla principal de la aplicación sin interferir con las tareas principales.

**Independent Test**: Inspeccionar el pie de página tanto en la página de inicio pública como en el panel privado (`/dashboard`), verificar la presencia del enlace a "Términos y Condiciones" y comprobar que al hacer clic dirija a la ruta `/terminos-y-condiciones`.

**Acceptance Scenarios**:

1. **Given** que un usuario se encuentra en la página de inicio pública, **When** revisa el pie de página (Footer), **Then** visualiza un enlace a "Términos y Condiciones" que navega a `/terminos-y-condiciones`.
2. **Given** que un usuario autenticado se encuentra en su panel privado (`/dashboard`), **When** revisa el pie de página, **Then** visualiza el enlace a "Términos y Condiciones" accesible y funcional.

---

### Edge Cases

- ¿Qué sucede si un usuario completa todos los campos del formulario, tilda la casilla y luego borra un campo obligatorio? El botón de registro debe deshabilitarse porque la validez general del formulario requiere tanto campos válidos como la casilla aceptada.
- ¿Qué sucede si un usuario desmarca la casilla de Términos y Condiciones tras haberla marcado? El botón de registro debe inhabilitarse inmediatamente sin requerir revalidación manual de los otros campos.
- ¿Qué sucede si un usuario abre el enlace de Términos y Condiciones en una nueva pestaña y luego regresa? Los datos ya completados en el formulario deben persistir intactos, sin recargar la página ni limpiar valores.
- ¿Qué sucede si un usuario autenticado navega a `/terminos-y-condiciones`? La página debe ser accesible libremente sin forzar redirección al panel ni cerrar la sesión activa del usuario.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE exponer la ruta pública `/terminos-y-condiciones` accesible sin autenticación y para usuarios con sesión activa.
- **FR-002**: La vista de Términos y Condiciones DEBE presentar de manera estructurada y legible los apartados legales: normas generales de uso de la plataforma, responsabilidades de los servicios entre clientes y profesionales, tratamiento y protección de datos personales, y deslinde de responsabilidad de AlToque.
- **FR-003**: El formulario de registro de Cliente DEBE incluir una casilla de verificación obligatoria con la leyenda "Acepto los Términos y Condiciones de AlToque" posicionada antes del botón de envío.
- **FR-004**: El formulario de registro de Profesional DEBE incluir una casilla de verificación obligatoria con la leyenda "Acepto los Términos y Condiciones de AlToque" posicionada antes del botón de envío.
- **FR-005**: En ambas casillas de registro, el texto "Términos y Condiciones" DEBE ser un hipervínculo que abra la ruta `/terminos-y-condiciones` en una nueva pestaña del navegador, protegiendo los datos ingresados en el formulario de registro.
- **FR-006**: El sistema DEBE mantener el botón de envío de registro de Cliente y de Profesional deshabilitado mientras la casilla de Términos y Condiciones no esté marcada.
- **FR-007**: El pie de página (Footer) de la aplicación DEBE incluir el enlace a "Términos y Condiciones" en la vista pública de inicio.
- **FR-008**: El pie de página (Footer) de la aplicación DEBE incluir el enlace a "Términos y Condiciones" en el panel privado (`/dashboard`).

### Key Entities

- **Términos y Condiciones**: Documento legal informativo accesible a toda la comunidad que establece las pautas de utilización del servicio, obligaciones de las partes contratantes y de la plataforma, y políticas de privacidad de datos.
- **Aceptación de Términos**: Conformidad explícita otorgada por el usuario como condición necesaria para completar el registro de una cuenta en AlToque.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100% de los registros de cuentas (clientes y profesionales) procesados requieren la aceptación obligatoria de los Términos y Condiciones antes del envío.
- **SC-002**: En el 100% de los casos donde la casilla de Términos y Condiciones permanece desmarcada, el botón de registro se encuentra deshabilitado, impidiendo envíos involuntarios.
- **SC-003**: En el 100% de los casos de activación del enlace de Términos y Condiciones desde los formularios de registro, la vista legal se abre en una pestaña independiente, garantizando cero pérdida de información ya ingresada.
- **SC-004**: Los usuarios pueden acceder a la documentación legal desde el pie de página en 1 solo clic desde cualquier pantalla principal (pública o panel privado).
- **SC-005**: La vista de Términos y Condiciones carga y presenta su contenido de manera legible en menos de 1 segundo en condiciones normales de navegación.

## Assumptions

- El contenido legal es textual e informativo y no requiere persistencia de aceptación individual en base de datos adicional a la creación exitosa de la cuenta en el backend.
- La navegación en nueva pestaña (`target="_blank"`) es soportada por todos los navegadores modernos estándar utilizados por los usuarios de AlToque.
- La maquetación y diseño visual de la vista legal y componentes asociados siguen las pautas de estilo institucionales definidas en la constitución del frontend de AlToque (tipografías Poppins y Figtree, paleta institucional).
