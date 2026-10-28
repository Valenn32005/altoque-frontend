# AGENTS.md — AlToque Frontend

## Stack
- **Build**: Vite 8 + `@vitejs/plugin-react`, TS 5 (strict). Entry: `src/main.tsx`, `index.html`.
- **Runtime**: React 19, React Router 7, Axios 1.x, Tailwind CSS 3, Lucide React.
- **Tests**: Vitest 5 + jsdom + React Testing Library (`src/test/setup.ts`). Globals enabled.
- **Lint/Format**: ESLint 9 (flat) + `typescript-eslint` + `eslint-plugin-react`, Prettier 3.

## Dev environment
- **Node**: >=18 LTS (per README). **Dev server port**: `4173` (Vite `server.port: 4173`). `npm run dev` starts Vite there; README also points to `http://localhost:4173/`.
- **API base**: Frontend expects backend at `http://localhost:8080` (see `.env.example` / README). 
- **Vite proxy (dev)**: `/api` and `/media` proxied to `http://localhost:8080` with `changeOrigin: true` (`vite.config.ts`). Docker Nginx proxies `/api/*` to `altoque-backend:8080` in the same network.
- **Env vars** (see README): `VITE_API_BASE_URL` (default `http://localhost:8080`, required in practice), `VITE_APP_TITLE`, `VITE_ENABLE_MOCK_API`, `VITE_GOOGLE_CLIENT_ID` (no `client_secret` in frontend). Copy `.env.example` → `.env`.
- **Backend dependency**: Many flows require backend running (see README "Levantar el Backend"). Health check: `curl -i http://localhost:8080/api/v1/health`.

## Commands (exact)
| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on `http://localhost:4173/` |
| `npm run build` | `tsc && vite build` → outputs to `dist/` |
| `npm run preview` | Preview production build on `http://localhost:4173/` |
| `npm run test` | `vitest run` (single run) |
| `npm run test:watch` | `vitest` in watch mode |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | `eslint . --ext ts,tsx` |

**Notes:** `build` does a typecheck first (`tsc && vite build`). Prefer `npm run typecheck` for a quick type pass; `npm run lint` uses flat config with `react/react-in-jsx-scope` off and `no-console: warn`.

## Path aliases
`tsconfig.json` `baseUrl: "."` with:
- `@/components/*` → `src/components/*`
- `@/services/*` → `src/services/*`
- `@/types/*` → `src/types/*`
- `@/hooks/*` → `src/hooks/*`

Vite resolves via `vite-tsconfig-paths`. Use these aliases when importing from those folders.

## Architecture notes (repo-specific)
- **Auth/session**: `src/context/AuthContext.tsx` + `useAuth()`; session persisted in `localStorage` key `al_toque_session`. Authenticated users visiting `/login` are redirected to `/`. Header shows auth state and logout. API calls go `components/UI → AuthContext/useAuth → authService → apiClient` (Axios with `Authorization: Bearer <token>` interceptor). 
- **Login flow details** (from README): client-side validation < 100ms, generic errors on 401 (no account enumeration), 403 for unverified accounts shows resend via `POST /api/v1/auth/resend-verification`, handles 429/network, Google OAuth via Google Identity Services → `POST /api/v1/login/google`. 
- **Structure**: `src/components/`, `src/pages/`, `src/services/`, `src/context/`, `src/hooks/`, `src/types/`, `src/utils/`, `src/constants/`, `src/test/`. App entry `src/App.tsx`, `src/main.tsx`. 
- **Docker**: `docker-compose.yml` + `Dockerfile` present; Nginx config in `nginx.conf*`.

## Gotchas
- **Backend must be up** for real API calls; without it UI renders but requests fail. Follow README backend setup (Docker Compose in sibling repo) or ensure `http://localhost:8080` is reachable.
- **Dev port is 4173** (not default 5173). Preview also uses 4173.
- **Google OAuth**: `VITE_GOOGLE_CLIENT_ID` empty → button operates in info/simulated mode; never put `client_secret` in frontend.
- **Strict TS**: `strict`, `noImplicitAny`, `strictNullChecks`, `useUnknownInCatchVariables` enabled.
- **Tests**: Vitest globals + jsdom; setup in `src/test/setup.ts`. `@testing-library/*` installed.
- **Proxy**: In dev, `/api` and `/media` go through Vite proxy to backend; in Docker/Nginx different routing applies.
