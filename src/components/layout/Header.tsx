import { Link } from 'react-router-dom';

export function Header() {
  return (
    <header className="bg-brand-blue text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 hover:opacity-95 transition-opacity">
          <span className="font-heading text-2xl font-bold tracking-tight">AlToque</span>
          <span className="hidden text-sm text-blue-100 sm:inline">Marketplace de Servicios</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link to="/" className="transition-colors hover:text-blue-100">
            Inicio
          </Link>
          <Link
            to="/registro/profesional"
            aria-label="Registrarme como profesional"
            className="rounded-full border border-white/70 px-4 py-2 font-bold text-white transition-colors hover:bg-white/10"
          >
            Soy profesional
          </Link>
          <Link
            to="/registro"
            className="rounded-full bg-brand-green px-4 py-2 font-bold text-white transition-colors hover:bg-brand-green-dark"
          >
            Crear cuenta
          </Link>
        </nav>
      </div>
    </header>
  );
}
