import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Heart,
  Info,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardLayout } from '../components/layout/DashboardLayout';
import { useFavoritesList } from '../hooks/useFavoritesList';
import { FavoriteCard } from '../components/favorites/FavoriteCard';
import { DASHBOARD_PATH } from '../constants/routes';
import { PageContainer } from '../components/ui/PageContainer';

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

  const [lastRemovedName, setLastRemovedName] = useState<string | null>(null);

  useEffect(() => {
    if (!lastRemovedName) {
      return;
    }

    const timeoutId = window.setTimeout(() => setLastRemovedName(null), 8000);
    return () => window.clearTimeout(timeoutId);
  }, [lastRemovedName]);

  const handleRemove = async (professionalId: string) => {
    const professional = items.find((item) => item.id === professionalId);
    const removed = await removeFavoriteFromList(professionalId);

    if (removed && professional) {
      setLastRemovedName(professional.fullName);
    }

    return removed;
  };

  const favoritesLabel =
    totalElements === 1 ? '1 profesional' : `${totalElements} profesionales`;

  return (
    <DashboardLayout>
      <PageContainer className="space-y-6">
        {/* Volver al inicio */}
        <div>
          <Link
            to={DASHBOARD_PATH}
            className="inline-flex items-center gap-2 text-sm font-semibold text-brand-green transition hover:text-brand-green-dark"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            Volver al inicio
          </Link>
        </div>

        {/* Encabezado */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-heading text-3xl font-bold tracking-tight text-brand-ink">
                Favoritos
              </h1>
              <span
                aria-label={`${favoritesLabel} guardados`}
                className="inline-flex min-w-[2rem] items-center justify-center rounded-full bg-brand-green-tint px-2.5 py-0.5 text-sm font-bold text-brand-green"
              >
                {totalElements}
              </span>
            </div>
            <p className="mt-2 text-sm text-brand-muted sm:text-[15px]">
              Los profesionales que guardaste, a mano para cuando los necesites.
            </p>
          </div>

          <Link
            to="/buscar"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-brand-green px-5 py-2.5 text-sm font-semibold text-brand-green transition hover:bg-brand-green-tint focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
          >
            <Search size={16} aria-hidden="true" />
            Buscar profesionales
          </Link>
        </header>
        <PageContainer variant="contained" className="space-y-6">

        {/* Alerta de error global */}
        {error && (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-xl border border-brand-red/30 bg-brand-red-tint p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-red-tint text-sm font-bold text-brand-red">
                !
              </span>
              <p className="text-sm font-medium text-brand-red">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-brand-ink shadow-sm transition hover:bg-brand-ice focus:outline-none focus:ring-2 focus:ring-brand-blue"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Reintentar
            </button>
          </div>
        )}

        {/* Aviso de profesional quitado */}
        {lastRemovedName && (
          <div
            role="status"
            className="flex items-start justify-between gap-4 rounded-xl bg-brand-green-tint px-5 py-4"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                size={20}
                strokeWidth={1.8}
                className="mt-0.5 flex-shrink-0 text-brand-green"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-bold text-brand-ink">
                  Quitaste a {lastRemovedName} de favoritos
                </p>
                <p className="mt-0.5 text-[13px] text-brand-muted">
                  Si cambiás de idea, podés volver a guardarlo desde su perfil.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLastRemovedName(null)}
              aria-label="Cerrar aviso"
              className="inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-brand-muted transition hover:bg-brand-ice/70 hover:text-brand-ink focus:outline-none focus:ring-2 focus:ring-brand-green"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Estado de carga */}
        {isLoading && (
          <div
            data-testid="favorites-loading-skeleton"
            className="overflow-hidden rounded-card border border-brand-line bg-white shadow-sm"
          >
            <div className="flex items-center justify-between px-5 py-5">
              <div className="h-5 w-48 animate-pulse rounded bg-brand-line" />
              <div className="h-4 w-24 animate-pulse rounded bg-brand-line" />
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 p-5">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="space-y-4 rounded-xl border border-brand-line p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 flex-shrink-0 animate-pulse rounded-full bg-brand-line" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-32 animate-pulse rounded bg-brand-line" />
                      <div className="h-3 w-24 animate-pulse rounded bg-brand-line" />
                    </div>
                  </div>
                  <div className="h-8 w-full animate-pulse rounded-full bg-brand-line" />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Estado vacío */}
        {!isLoading && items.length === 0 && !error && (
          <section
            aria-label="Sin favoritos"
            className="rounded-card border border-brand-line bg-white px-6 py-14 text-center shadow-sm sm:py-16"
          >
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-green-tint">
              <Heart
                size={36}
                strokeWidth={1.5}
                className="text-brand-green"
                aria-hidden="true"
              />
            </div>

            <h2 className="mt-6 font-heading text-xl font-bold text-brand-ink sm:text-2xl">
              Todavía no tenés favoritos
            </h2>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-brand-muted">
              Buscá profesionales por oficio y guardá los perfiles que te interesen. La
              próxima vez los vas a encontrar acá.
            </p>

            <Link
              to="/buscar"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-green px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-green-dark focus:outline-none focus:ring-2 focus:ring-brand-green focus:ring-offset-2"
            >
              <Search size={16} aria-hidden="true" />
              Buscar profesionales
            </Link>

            <div className="mx-auto mt-8 flex max-w-xl items-start gap-3 rounded-xl bg-brand-ice px-5 py-4 text-left">
              <Heart
                size={20}
                strokeWidth={1.8}
                className="mt-0.5 flex-shrink-0 text-brand-green"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-brand-ink">
                  ¿Encontraste a alguien para tu próximo trabajo?
                </p>
                <p className="mt-0.5 text-[13px] text-brand-muted">
                  Entrá a su perfil y elegí «Guardar en favoritos».
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Listado de profesionales guardados */}
        {!isLoading && items.length > 0 && (
          <>
            <section
              aria-labelledby="saved-professionals-title"
              className="overflow-hidden rounded-card border border-brand-line bg-white shadow-sm"
            >
              <div className="flex items-center justify-between gap-3 border-b border-brand-line px-5 py-5">
                <h2
                  id="saved-professionals-title"
                  className="font-heading text-xl font-bold text-brand-ink"
                >
                  Profesionales guardados
                </h2>
                <span className="text-sm text-brand-muted">{favoritesLabel}</span>
              </div>

              <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 p-5">
                {items.map((item) => (
                  <FavoriteCard
                    key={item.id}
                    professional={item}
                    onRemove={handleRemove}
                    isRemoving={isRemovingId === item.id}
                  />
                ))}
              </div>
            </section>

            <p className="flex items-center gap-2 text-[13px] text-brand-muted">
              <Info size={15} className="flex-shrink-0" aria-hidden="true" />
              Podés sumar profesionales desde su perfil con «Guardar en favoritos».
            </p>

            {/* Controles de paginación */}
            {totalPages > 1 && (
              <nav
                aria-label="Paginación de favoritos"
                className="flex items-center justify-between border-t border-brand-line pt-4"
              >
                <button
                  type="button"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 0}
                  className="inline-flex items-center rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink shadow-sm transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-40"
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
                  className="inline-flex items-center rounded-full border border-brand-line bg-white px-4 py-2 text-sm font-medium text-brand-ink shadow-sm transition hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Siguiente
                </button>
              </nav>
            )}
          </>
        )}
        </PageContainer>
      </PageContainer>
    </DashboardLayout>
  );
}

export default MyFavoritesPage;
