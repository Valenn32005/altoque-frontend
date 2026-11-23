import { useEffect, useState } from 'react';
import { Reveal } from '../../components/home/Reveal';
import { getFeaturedProfessionals } from '../../services/featuredProfessionalsService';
import type { FeaturedProfessional } from '../../types/featuredProfessional';
import { getInitials } from '../../utils/initials';
import { toMediaSrc } from '../../utils/mediaUrl';
import { SECTION_PAD, INNER } from './homeShared';

/** Con menos tarjetas que estas no hay con qué llenar el carrusel: quedan quietas y centradas. */
const MIN_FOR_CAROUSEL = 3;
/** Segundos que tarda cada tarjeta en recorrer la pantalla (velocidad constante). */
const SECONDS_PER_CARD = 6;

function ProfessionalCard({ pro }: { pro: FeaturedProfessional }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  return (
    <div className="landing-card pros-card border border-brand-line bg-white p-6">
      <div className="mb-3 flex items-center gap-3">
        {photoFailed ? (
          <div className="flex h-14 w-14 flex-none items-center justify-center rounded-full bg-brand-blue text-sm font-bold text-white">
            {getInitials(pro.displayName, 'A')}
          </div>
        ) : (
          <img
            src={toMediaSrc(pro.photoUrl)}
            alt={`Foto de ${pro.displayName}`}
            loading="lazy"
            onError={() => setPhotoFailed(true)}
            className="h-14 w-14 flex-none rounded-full object-cover"
          />
        )}
        <div className="min-w-0">
          <h3 className="truncate text-lg font-bold text-brand-ink">{pro.displayName}</h3>
          {pro.tradeName && <small className="text-sm text-brand-muted">{pro.tradeName}</small>}
        </div>
      </div>
      {pro.description && (
        <p className="text-base font-medium text-brand-muted">{pro.description}</p>
      )}
    </div>
  );
}

/* ─── Sección "Profesionales": carrusel automático con profesionales reales ─── */
export function ProfessionalsSection() {
  const [pros, setPros] = useState<readonly FeaturedProfessional[]>([]);

  useEffect(() => {
    let cancelled = false;
    getFeaturedProfessionals()
      .then((list) => {
        if (!cancelled) setPros(list.filter((pro) => Boolean(pro.photoUrl)));
      })
      .catch(() => {
        // Sin conexión o sin datos: la sección simplemente no se muestra.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (pros.length === 0) {
    // Sin profesionales con foto la sección no se muestra, pero el ancla del menú sigue existiendo.
    return <div id="profesionales" />;
  }

  const isCarousel = pros.length >= MIN_FOR_CAROUSEL;
  return (
    <section id="profesionales" className={SECTION_PAD}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">Profesionales en AlToque</h2>
          <p className="landing-body mb-10 text-brand-muted">
            Algunos de los profesionales que ya forman parte de la plataforma.
          </p>
        </Reveal>
        <div className={isCarousel ? 'pros-viewport' : 'flex flex-wrap justify-center gap-6'}>
          {isCarousel ? (
            <div
              className="pros-track"
              style={{ animationDuration: `${pros.length * SECONDS_PER_CARD}s` }}
            >
              {pros.map((pro, index) => (
                <ProfessionalCard key={`a-${index}`} pro={pro} />
              ))}
              {/* Segunda copia para que el giro no tenga cortes; los lectores de pantalla la omiten. */}
              <div aria-hidden="true" className="pros-dup">
                {pros.map((pro, index) => (
                  <ProfessionalCard key={`b-${index}`} pro={pro} />
                ))}
              </div>
            </div>
          ) : (
            pros.map((pro, index) => <ProfessionalCard key={index} pro={pro} />)
          )}
        </div>
      </div>
    </section>
  );
}
