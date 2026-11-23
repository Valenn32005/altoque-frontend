import { HeartHandshake, LifeBuoy, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

/* ─── Grilla de 4 tarjetas ─────────────────────────────────────────────── */
const PILLARS: ReadonlyArray<{
  icon: LucideIcon;
  title: string;
  text: string;
}> = [
  {
    icon: ShieldCheck,
    title: 'Seguridad',
    text: 'Tu plata queda guardada hasta que todo esté bien.',
  },
  {
    icon: HeartHandshake,
    title: 'Respeto',
    text: 'Reseñas reales y reportes para cuidar la comunidad.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Control',
    text: 'Comparás cotizaciones y elegís vos, sin apuros.',
  },
  {
    icon: LifeBuoy,
    title: 'Soporte',
    text: 'Si algo sale mal, podés iniciar un reclamo.',
  },
];

export function PillarsSection() {
  return (
    <section id="seguridad" className={SECTION_PAD}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-12 text-center text-brand-ink">
            Pensado para que estés tranquilo
          </h2>
        </Reveal>
        <div className="snap-row grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map(({ icon: Icon, title, text }, index) => (
            <Reveal key={title} delay={index * 100} className="h-full">
              <div className="landing-card h-full bg-white p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-green-tint text-brand-green-dark">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-bold text-brand-ink">
                  {title}
                </h3>
                <p className="mt-2 text-base font-medium text-brand-muted">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
