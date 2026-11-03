# Quickstart Guide: US 08 — Comparar Cotizaciones Recibidas por Solicitud (Frontend)

Esta guía describe cómo levantar y validar la funcionalidad de visualización y comparación de cotizaciones del Cliente en el entorno local.

---

## 1. Prerrequisitos

- Node.js >= 18 LTS
- Servidor de desarrollo Vite en puerto `4173` (`npm run dev`)
- Variable de entorno `VITE_ENABLE_MOCK_API=true` para pruebas aisladas con mocks, o backend Spring Boot corriendo en `http://localhost:8080`.

---

## 2. Ejecución Local con Mocks

1. En la raíz del repositorio, asegurarse de que `.env` tenga:
   ```bash
   VITE_ENABLE_MOCK_API=true
   ```
2. Iniciar la aplicación:
   ```bash
   npm run dev
   ```
3. Abrir en el navegador:
   `http://localhost:4173/`

---

## 3. Escenarios de Validación Manual (Alineados con UI Reference)

### Escenario A: Pantalla Principal con Cotizaciones (Referencia 8.0)
1. Iniciar sesión como Cliente (ej. `cliente@altoque.com` / `Password123!`).
2. Acceder a `/solicitudes/1042/presupuestos`.
3. **Verificar**:
   - Cabecera: `Solicitud #1042 · Activa`, badge verde `3 cotizaciones`.
   - Título: `Instalación de aire acondicionado split`.
   - Descripción y metadatos con iconos: Oficio (`Aire acondicionado`), Zona (`Palermo, CABA`), Turno (`Jue 5/11 · Tarde`).
   - Título de sección: `Cotizaciones recibidas`.
   - 3 tarjetas de cotización:
     1. Valeria Ortiz: `$ 178.000`, `Plazo: 2 días`, `⭐ 4.9 · 62 trabajos`, nota con garantía.
     2. Martín Sosa: `$ 185.000`, `Plazo: 2 días`, `⭐ 4.7 · 41 trabajos`.
     3. Gabriel Núñez: `$ 210.000`, `Plazo: 1 día`, `⭐ 4.4 · 18 trabajos`.
   - Botones en cada tarjeta: `Ver perfil completo` y `Aceptar cotización`.

### Escenario B: Detalle Individual en 2 Columnas (Referencia 8.2)
1. En la tarjeta de Valeria Ortiz, hacer clic en `Ver perfil completo`.
2. **Verificar**:
   - Enlace superior `← Volver a las cotizaciones`.
   - Columna izquierda: Avatar "VO", nombre "Valeria Ortiz", `⭐ 4.9 · 62 trabajos completados`, bio de técnica en refrigeración, zonas de trabajo ("Palermo, Recoleta, Belgrano") y reseñas recientes con comentarios.
   - Columna derecha: Título "Su cotización", `$ 178.000`, `Plazo: 2 días`, alcance y botón `Aceptar cotización`.
3. Hacer clic en `← Volver a las cotizaciones` y verificar el retorno fluido al listado.

### Escenario C: Estado Vacío con Reloj de Arena (Referencia 8.3)
1. Acceder a una solicitud sin cotizaciones recibidas (ej. `/solicitudes/9999/presupuestos`).
2. **Verificar**:
   - Tarjeta de solicitud con badge `0 cotizaciones`.
   - Contenedor central con icono de reloj de arena (`Hourglass`).
   - Título: `Todavía no recibiste cotizaciones`.
   - Texto descriptivo: `Te avisamos apenas un profesional cotice tu solicitud.`

### Escenario D: Ordenamiento y Comparación
1. En la barra de controles de ordenamiento, seleccionar `Menor precio`.
2. **Verificar**: Valeria Ortiz ($ 178.000) aparece primero, seguida de Martín Sosa ($ 185.000) y Gabriel Núñez ($ 210.000).
3. Seleccionar `Menor tiempo`: Gabriel Núñez (1 día) aparece primero.
4. Seleccionar `Mejor calificación`: Valeria Ortiz (4.9) aparece primero.

---

## 4. Validación Automatizada (Tests)

Ejecutar la suite de tests de tipo estricto y componentes:

```bash
# Typecheck
npm run typecheck

# Tests unitarios y de componentes
npm run test

# Linting
npm run lint
```
