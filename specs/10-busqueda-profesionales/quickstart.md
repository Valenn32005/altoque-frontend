# Quickstart & Validation Guide: Búsqueda de Profesionales (US 10)

## 1. Verificación en Entorno Local

### Prerrequisitos
- Usuario con rol `CLIENT` autenticado.
- Backend en ejecución o mock local configurado con datos de búsqueda en `/api/v1/professionals/search`.

### Escenarios de Prueba Manual

#### Escenario 1: Flujo Principal de Búsqueda por Oficio
1. Iniciar sesión con un usuario cliente y navegar a `/buscar`.
2. Verificar que se muestre el selector de oficios cargado desde `useTradesCatalog`.
3. Seleccionar el oficio "Plomería".
4. **Resultado esperado**: La búsqueda se dispara automáticamente, muestra el indicador de carga y renderiza las tarjetas de profesionales de plomería con su rating, reseñas y costo.

#### Escenario 2: Filtrado por Rango de Costo y Verificación
1. Con los resultados visibles, ingresar en el panel de filtros: Costo Mínimo `$10000` y Costo Máximo `$25000`.
2. Activar el checkbox "Con matrícula / documentación".
3. Hacer clic en el botón verde **"Aplicar filtros"**.
4. **Resultado esperado**: Se refresca la lista con los profesionales que cumplen el rango y cuentan con documentación acreditada.

#### Escenario 3: Validación Cliente de Rango Inválido
1. Ingresar Costo Mínimo `$30000` y Costo Máximo `$15000`.
2. Pulsar **"Aplicar filtros"**.
3. **Resultado esperado**: No se realiza ninguna petición HTTP. Aparece un mensaje de validación: *"El costo mínimo no puede ser superior al costo máximo"*.

#### Escenario 4: Paginación "Ver más profesionales" (Append)
1. Para una búsqueda con más de 10 resultados, scrollear hasta el pie de la lista.
2. Hacer clic en el botón **"Ver más profesionales"**.
3. **Resultado esperado**: El botón muestra estado de carga brevemente y los 10 resultados siguientes se agregan al final de la lista sin perder los primeros 10.

#### Escenario 5: Navegación al Perfil Detallado
1. En cualquiera de las tarjetas de resultados, hacer clic en "Ver perfil" o sobre la tarjeta.
2. **Resultado esperado**: La aplicación navega a `/profesionales/:id` cargando el perfil completo del profesional seleccionado.

---

## 2. Comandos de Verificación Automatizada

```bash
# Ejecutar suite de pruebas de búsqueda
npm test src/services/searchService.test.ts
npm test src/hooks/useProfessionalSearch.test.ts
npm test src/pages/SearchPage.test.tsx
npm test src/App.test.tsx

# Ejecutar linter y formateador
npm run lint
```
