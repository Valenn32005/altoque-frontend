import { Link } from 'react-router-dom';
import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

/* ─── Sección "¿Qué es?" ───────────────────────────────────────────────── */
export function WhatIsSection() {
  return (
    <section id="que-es" className={SECTION_PAD}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">
            Una plataforma, dos formas de usarla
          </h2>
          <p className="landing-body mb-10 text-brand-muted">
            En AlToque conectamos ambos lados del oficio con perfiles claros,
            reseñas verificadas y cobros protegidos.
          </p>
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:gap-6">
          <Reveal className="h-full">
            <div className="flex h-full flex-col rounded-[24px] bg-brand-green p-4 text-white shadow-[0_24px_44px_-26px_rgba(17,102,63,0.7)] sm:rounded-[32px] sm:p-10">
              <span className="mb-3 self-start rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold sm:mb-4 sm:px-3 sm:text-xs">
                Rol cliente
              </span>
              <h3 className="mb-3 font-heading text-base font-bold leading-snug text-white sm:mb-5 sm:text-2xl">
                Si necesitás un arreglo en casa
              </h3>
              <ul className="m-0 mb-5 grid list-none gap-2 p-0 text-[12px] font-medium leading-snug sm:mb-8 sm:gap-3 sm:text-base">
                {[
                  'Revisá perfiles con experiencia, fotos de trabajos y credenciales.',
                  'Recibí y compará cotizaciones antes de decidir.',
                  'Pagá con dinero retenido hasta confirmar que quedó todo bien.',
                  'Pedí ayuda urgente de profesionales disponibles cerca tuyo.',
                ].map((item) => (
                  <li key={item} className="flex gap-1.5 sm:gap-2.5">
                    <span className="font-bold" aria-hidden="true">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/registro/cliente"
                className="landing-btn mt-auto self-start bg-brand-paper !px-3 text-brand-night sm:!px-8"
              >
                Soy cliente
              </Link>
            </div>
          </Reveal>

          <Reveal className="h-full" delay={140}>
            <div className="flex h-full flex-col rounded-[24px] bg-brand-blue p-4 text-white shadow-[0_24px_44px_-26px_rgba(3,92,151,0.7)] sm:rounded-[32px] sm:p-10">
              <span className="mb-3 self-start rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold sm:mb-4 sm:px-3 sm:text-xs">
                Rol profesional
              </span>
              <h3 className="mb-3 font-heading text-base font-bold leading-snug text-white sm:mb-5 sm:text-2xl">
                Si ofrecés un oficio
              </h3>
              <ul className="m-0 mb-5 grid list-none gap-2 p-0 text-[12px] font-medium leading-snug sm:mb-8 sm:gap-3 sm:text-base">
                {[
                  'Mostrá tu experiencia, matrícula y portfolio a nuevos vecinos.',
                  'Recibí solicitudes reales cercanas a tu zona y especialidad.',
                  'Construí reputación con calificaciones y reseñas de clientes.',
                  'Gestioná cotizaciones, contrataciones y cobros en un solo lugar.',
                ].map((item) => (
                  <li key={item} className="flex gap-1.5 sm:gap-2.5">
                    <span className="font-bold" aria-hidden="true">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/registro/profesional"
                className="landing-btn mt-auto self-start bg-brand-paper !px-3 text-brand-night sm:!px-8"
              >
                Soy profesional
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
