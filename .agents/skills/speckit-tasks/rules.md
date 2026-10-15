# Frontend Context & Architecture Rules

## Tech Stack
- React 18, TypeScript, Axios/Fetch, CSS/Tailwind.

## Agent Workflow & Responsibilities
1. **Type Safety**: Define interfaces en TypeScript en `src/types/` que coincidan exactamente con los DTOs JSON del backend.
2. **Component Structure**: Separa componentes visuales (UI) de los servicios de llamada a la API (`src/services/`).
3. **State & Forms**: Maneja validaciones de formularios en el cliente antes de enviar la petición al backend.
