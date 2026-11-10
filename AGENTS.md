# AGENTS.md — AlToque Frontend

React SPA (marketplace de servicios) that talks to the sibling `Backend_AlToque` API. Feature work is tracked as Spec Kit specs under `specs/<NN-name>/`; the project rules live in `.specify/memory/constitution.md`. There is no CI — verification is local.

## Commands
| Command | Notes |
| --- | --- |
| `npm run dev` | Vite on `http://localhost:4173/` (not 5173) |
| `npm run build` | `tsc && vite build` → `dist/` (typecheck runs first) |
| `npm run test` | `vitest run` |
| `npm run test:watch` | Vitest watch mode |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `eslint . --ext ts,tsx` |
| `npm run test -- src/utils/dni.test.ts` | Single test file (verified); `npx vitest run <path>` also works |
| `npx prettier --write <file>` | No `format` script exists |

Suggested order when finishing work: `lint` → `typecheck` → `test`.

## Stack & environment
- React 19, React Router 7, Axios 1.x, Tailwind 3, Vite 8, Vitest 5 + jsdom + RTL, TS 5 strict (`strictNullChecks`, `noImplicitAny`, `useUnknownInCatchVariables`).
- Backend expected at `http://localhost:8080`; Vite proxies `/api` and `/media` there. Health: `curl -i http://localhost:8080/api/v1/health`. Many flows fail without it.
- Env: `VITE_API_BASE_URL`, `VITE_APP_TITLE`, `VITE_ENABLE_MOCK_API`, `VITE_GOOGLE_CLIENT_ID`. Copy `.env.example` → `.env` (`.env` is gitignored). Never add a Google `client_secret`.
- Node 18+ per README; the Docker build uses `node:20-alpine`.

## Architecture that is not obvious from filenames
- Layer contract (enforced by the constitution): `components/pages` → `hooks` → `services` → `apiClient`. Never call `axios`/`fetch` from components.
- `src/App.tsx` contains both the route table and the layout switch. Dashboard/portfolio/admin/chat/notifications routes render without the public Header/Footer; profile views swap layouts. Add new routes in `App.tsx` and path helpers in `src/constants/routes.ts`.
- Session: `AuthContext`/`useAuth` persists `al_toque_session` in `localStorage`; `apiClient` injects `Authorization: Bearer` from that session or the legacy `authToken`/`token` keys, and globally handles 403 `ACCOUNT_BANNED`/`ACCOUNT_RESTRICTED` via a `window` event.
- Roles are `CLIENT`, `PROFESSIONAL`, `ADMIN`; dual-role accounts get a role-selection modal and `authService.switchRole`. `ProtectedRoute` enforces `allowedRoles`, redirects unauthenticated users to `/login`, and sends `ADMIN` users to `/admin`.
- Mock mode is a per-service singleton switch, not a global interceptor: most services define `xxxServiceReal` + `xxxService.mock.ts` and export `xxxService = VITE_ENABLE_MOCK_API === 'true' ? xxxMockService : xxxServiceReal`. `solicitudService` is the exception (no runtime mock switch).
- Realtime chat uses SSE (`src/services/chatStream.ts`) plus an in-process event bus (`src/services/realtimeEvents.ts`); there is no polling. Nginx has a dedicated no-buffering rule for `/api/v1/chat/stream`.
- Render backend media URLs are normalized by `toMediaSrc()` in `src/utils/mediaUrl.ts`, which rewrites only localhost/127.0.0.1 `/media/` URLs to relative paths.

## Testing quirks
- Tests are colocated: `Foo.tsx` → `Foo.test.tsx`; there are very many, mostly component/service level.
- Use `MemoryRouter` in component tests and `vi.mock('../services/...')` rather than hitting `apiClient`.
- Mounting `AuthProvider` triggers `authService.getStoredSession`, `professionalService.getMyProfessionalProfile`, and `clientProfileService.getMyClientProfile`; mock those modules or tests will fail/hang (see `src/pages/LoginPage.test.tsx`).
- `src/test/setup.ts` enables jest-dom and stubs `URL.createObjectURL`/`revokeObjectURL`. Vitest globals are enabled, though files often import `describe`/`it` explicitly.
- No coverage configuration and no CI workflow to mimic.

## Conventions & gotchas
- Imports use relative paths everywhere (~1000+); `@/components`, `@/services`, `@/types`, `@/hooks` aliases exist but are unused. Match the relative-import style.
- Prettier: single quotes, semicolons, 2 spaces, `trailingComma: es5`.
- Default API timeout is intentionally `120000` ms (`src/services/apiClient.ts`) to survive Render free-tier cold starts; upload endpoints set their own ~60 s timeout. Do not shorten casually.
- Visual reference lives in `docs/ui-reference/AlToque_flujo_completo_v2.html` and `dashboard-layout.html`. The constitution still names a nonexistent `docs/ui-reference/base.html`; use the actual files and the Tailwind `brand-*` tokens.
- Docker: `docker compose up --build` maps host `4173` → container `80` and requires an existing external network `altoque-network`. `nginx.conf` is used for Compose; `nginx.conf.template` substitutes `${BACKEND_URL}` on Render and proxies SSE without buffering.
- Spec Kit workflow: `specs/<feature>/spec.md|plan.md|tasks.md`; `.specify/feature.json` points at the current feature, and OpenCode commands are in `.opencode/commands/speckit.*`. Read the active spec before changing a feature.
- Local checkout integrates on `dev`; recent PRs merge `feature/*` branches into `dev` (not `main`).
