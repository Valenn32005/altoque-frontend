# Quickstart & Validation Guide: Términos y Condiciones

**Feature**: [spec.md](./spec.md) | **Date**: 2026-10-26

Este documento describe los escenarios de verificación para comprobar de punta a punta la implementación de la vista de Términos y Condiciones, los enlaces en pies de página y la validación obligatoria en registros.

---

## 1. Prerrequisitos

- Node.js instalado (versión 20+ recomendada).
- Dependencias instaladas:
  ```bash
  npm install
  ```

---

## 2. Ejecución del Servidor de Desarrollo

```bash
npm run dev
```

La aplicación estará disponible localmente en `http://localhost:5173`.

---

## 3. Escenarios de Validación Manual

### Escenario 1: Consulta de la Vista Legal Dedicada
1. Abrir el navegador e ingresar a `http://localhost:5173/terminos-y-condiciones`.
2. **Resultado esperado**:
   - La página carga sin requerir inicio de sesión.
   - Se visualizan claramente los 6 apartados legales estructurados (normas de uso, responsabilidades, relación cliente-profesional, privacidad y tratamiento de datos, deslinde de responsabilidades, vigencia).
   - El diseño y la tipografía respetan la identidad institucional (`Poppins` y `Figtree`).

### Escenario 2: Enlace en Pie de Página Público y Privado
1. **Página pública**:
   - Navegar a `http://localhost:5173/`.
   - Bajar hasta el pie de página (Footer).
   - Verificar la presencia del enlace "Términos y Condiciones" y hacer clic.
   - **Resultado esperado**: Navega fluidamente a `/terminos-y-condiciones`.
2. **Panel privado (`/dashboard`)**:
   - Iniciar sesión como Cliente o Profesional.
   - Navegar al dashboard (`http://localhost:5173/dashboard`).
   - Desplazarse al final del panel.
   - **Resultado esperado**: El pie de página está visible y contiene el enlace a "Términos y Condiciones".

### Escenario 3: Bloqueo de Envío y Preservación de Datos en Registro de Cliente
1. Navegar a `http://localhost:5173/registro/cliente`.
2. Completar nombre, email válido, contraseña que cumpla con los requisitos y DNI válido.
3. Observar el botón "Crear cuenta":
   - **Resultado esperado**: El botón permanece **deshabilitado** mientras la casilla `Acepto los Términos y Condiciones de AlToque` esté desmarcada.
4. Hacer clic en el enlace "Términos y Condiciones":
   - **Resultado esperado**: Se abre la ruta `/terminos-y-condiciones` en una **nueva pestaña**.
   - Al regresar a la pestaña del formulario, **todos los datos completados se mantienen intactos**.
5. Marcar la casilla de Términos y Condiciones:
   - **Resultado esperado**: El botón "Crear cuenta" se **habilita** inmediatamente.
6. Desmarcar la casilla:
   - **Resultado esperado**: El botón "Crear cuenta" se **deshabilita** nuevamente al instante.

### Escenario 4: Bloqueo de Envío en Registro de Profesional
1. Navegar a `http://localhost:5173/registro/profesional`.
2. Completar datos de cuenta y seleccionar al menos un oficio para avanzar al paso final.
3. En el paso de declaración jurada:
   - **Resultado esperado**: Se visualiza la casilla de Términos y Condiciones junto a la declaración jurada.
   - El botón "Crear cuenta" solo se habilita si **ambas** casillas están tildadas.
   - Al desmarcar los Términos y Condiciones, el botón se bloquea de inmediato.

---

## 4. Ejecución de Pruebas Automatizadas

Para validar las pruebas unitarias y de componentes asociadas:

```bash
npm run test -- src/pages/TermsAndConditionsPage.test.tsx src/components/auth/ClientRegisterForm.test.tsx src/components/auth/professional/ProfessionalDeclarationStep.test.tsx src/components/layout/Footer.test.tsx
```

Para ejecutar la suite completa del proyecto:
```bash
npm run test -- --run
```
