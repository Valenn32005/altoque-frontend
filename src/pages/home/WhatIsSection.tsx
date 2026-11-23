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
        <div className="snap-row grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Reveal className="h-full">
            <div className="flex h-full flex-col rounded-[32px] bg-brand-green p-8 text-white shadow-[0_24px_44px_-26px_rgba(17,102,63,0.7)] sm:p-10">
              <span className="mb-4 self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                Rol cliente
              </span>
              <h3 className="mb-5 font-heading text-2xl font-bold text-white">
                Si necesitás un arreglo en casa
              </h3>
              <ul className="m-0 mb-8 grid list-none gap-3 p-0 text-base font-medium">
                {[
                  'Revisá perfiles con experiencia, fotos de trabajos y credenciales.',
                  'Recibí y compará cotizaciones antes de decidir.',
                  'Pagá con dinero retenido hasta confirmar que quedó todo bien.',
                  'Pedí ayuda urgente de profesionales disponibles cerca tuyo.',
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="font-bold" aria-hidden="true">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/registro/cliente"
                className="landing-btn mt-auto self-start bg-brand-paper text-brand-night"
              >
                Soy cliente
              </Link>
            </div>
          </Reveal>

          <Reveal className="h-full" delay={140}>
            <div className="flex h-full flex-col rounded-[32px] bg-brand-blue p-8 text-white shadow-[0_24px_44px_-26px_rgba(3,92,151,0.7)] sm:p-10">
              <span className="mb-4 self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                Rol profesional
              </span>
              <h3 className="mb-5 font-heading text-2xl font-bold text-white">
                Si ofrecés un oficio
              </h3>
              <ul className="m-0 mb-8 grid list-none gap-3 p-0 text-base font-medium">
                {[
                  'Mostrá tu experiencia, matrícula y portfolio a nuevos vecinos.',
                  'Recibí solicitudes reales cercanas a tu zona y especialidad.',
                  'Construí reputación con calificaciones y reseñas de clientes.',
                  'Gestioná cotizaciones, contrataciones y cobros en un solo lugar.',
                ].map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="font-bold" aria-hidden="true">
                      ✓
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
              <Link
                to="/registro/profesional"
                className="landing-btn mt-auto self-start bg-brand-paper text-brand-night"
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
