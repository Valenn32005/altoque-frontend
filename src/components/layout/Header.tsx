export function Header() {
  return (
    <header className="bg-blue-700 text-white shadow-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold tracking-tight">AlToque</span>
          <span className="hidden text-sm text-blue-200 sm:inline">Marketplace de Servicios</span>
        </div>
        <nav className="flex gap-4 text-sm">
          <a href="/" className="hover:text-blue-200 transition-colors">Inicio</a>
        </nav>
      </div>
    </header>
  );
}
