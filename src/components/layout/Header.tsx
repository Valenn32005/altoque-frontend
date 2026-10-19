import { Link } from 'react-router-dom';

export function Header() {
  return (
    <header className="bg-blue-700 text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <Link to="/" className="flex items-center gap-2 hover:opacity-95 transition-opacity">
          <span className="text-2xl font-bold tracking-tight">AlToque</span>
          <span className="hidden text-sm text-blue-200 sm:inline">Marketplace de Servicios</span>
        </Link>
        <nav className="flex gap-4 text-sm">
          <Link to="/" className="hover:text-blue-200 transition-colors">
            Inicio
          </Link>
        </nav>
      </div>
    </header>
  );
}
