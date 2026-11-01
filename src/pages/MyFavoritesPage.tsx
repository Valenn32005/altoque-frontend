import { Heart, RefreshCw, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFavoritesList } from '../hooks/useFavoritesList';
import { FavoriteCard } from '../components/favorites/FavoriteCard';

export function MyFavoritesPage() {
  const {
    items,
    page,
    totalPages,
    totalElements,
    isLoading,
    error,
    isRemovingId,
    goToPage,
    refetch,
    removeFavoriteFromList,
  } = useFavoritesList();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Encabezado */}
      <header className="mb-8">
        <h1 className="font-heading text-2xl font-bold text-brand-ink sm:text-3xl">
          Mis Favoritos
        </h1>
        <p className="mt-2 text-sm text-brand-muted sm:text-base">
          Accedé rápidamente a los profesionales que guardaste para tus futuros proyectos y reparaciones.
        </p>
      </header>

      {/* Alerta de error global */}
      {error && (
        <div
          role="alert"
          className="mb-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-brand-red">
              !
            </span>
            <p className="text-sm font-medium text-red-800">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-ink shadow-sm transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-blue"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reintentar
          </button>
        </div>
      )}

      {/* Estado de carga */}
      {isLoading && (
        <div
          data-testid="favorites-loading-skeleton"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="animate-pulse rounded-card border border-brand-line bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-slate-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                  <div className="h-3 w-1/2 rounded bg-slate-200" />
                </div>
              </div>
              <div className="mt-4 flex gap-2">
                <div className="h-5 w-16 rounded-full bg-slate-200" />
                <div className="h-5 w-20 rounded-full bg-slate-200" />
              </div>
              <div className="mt-5 border-t border-slate-100 pt-3">
                <div className="h-4 w-1/3 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Estado vacío */}
      {!isLoading && items.length === 0 && !error && (
        <section
          aria-label="Sin favoritos"
          className="flex flex-col items-center justify-center rounded-card border border-dashed border-brand-line bg-white px-6 py-16 text-center shadow-sm"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-red-tint text-brand-red">
            <Heart className="h-8 w-8 text-brand-red" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-heading text-lg font-bold text-brand-ink sm:text-xl">
            Aún no tenés profesionales guardados en favoritos
          </h2>
          <p className="mt-2 max-w-md text-sm text-brand-muted">
            Explorá el catálogo para encontrar especialistas calificados y guardalos acá para contactarlos fácilmente.
          </p>
          <div className="mt-6">
            <Link
              to="/buscar"
              className="inline-flex items-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-blue-dark focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Buscar profesionales
            </Link>
          </div>
        </section>
      )}

      {/* Listado de tarjetas de favoritos */}
      {!isLoading && items.length > 0 && (
        <>
          <div className="mb-4 flex items-center justify-between text-sm text-brand-muted">
            <span>
              Total de guardados: <strong className="text-brand-ink">{totalElements}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <FavoriteCard
                key={item.id}
                professional={item}
                onRemove={removeFavoriteFromList}
                isRemoving={isRemovingId === item.id}
              />
            ))}
          </div>

          {/* Controles de paginación */}
          {totalPages > 1 && (
            <nav
              aria-label="Paginación de favoritos"
              className="mt-8 flex items-center justify-between border-t border-brand-line pt-4"
            >
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                disabled={page <= 0}
                className="inline-flex items-center rounded-lg border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Anterior
              </button>

              <span className="text-sm font-medium text-brand-muted">
                Página {page + 1} de {totalPages}
              </span>

              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                disabled={page >= totalPages - 1}
                className="inline-flex items-center rounded-lg border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Siguiente
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default MyFavoritesPage;
