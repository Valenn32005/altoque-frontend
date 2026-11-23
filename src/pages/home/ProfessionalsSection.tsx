import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

/* ─── Sección "Profesionales" ──────────────────────────────────────────── */
const SAMPLE_PROS = [
  {
    initials: 'DP',
    name: 'Diego P.',
    trade: 'Gasista',
    distance: 'a 3 km',
    desc: 'Matrícula habilitante y más de 15 años de experiencia.',
    tags: [{ label: 'Credenciales presentadas', color: 'blue' as const }],
  },
  {
    initials: 'MS',
    name: 'Marina S.',
    trade: 'Pintora',
    distance: 'a 1,8 km',
    desc: 'Pintura de interiores y exteriores, con fotos de trabajos anteriores.',
    tags: [{ label: 'Trabajos con fotos', color: 'blue' as const }],
  },
  {
    initials: 'CR',
    name: 'Carlos R.',
    trade: 'Cerrajero',
    distance: 'a 2,1 km',
    desc: 'Apertura de puertas y cambio de cerraduras, a toda hora.',
    tags: [
      { label: 'Credenciales presentadas', color: 'blue' as const },
      { label: 'Acepta urgencias', color: 'red' as const },
    ],
  },
];

export function ProfessionalsSection() {
  return (
    <section id="profesionales" className={SECTION_PAD}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">Profesionales en AlToque</h2>
          <p className="landing-body mb-10 text-brand-muted">
            Perfiles de ejemplo para explorar la plataforma.
          </p>
        </Reveal>
        <div className="snap-row grid grid-cols-1 gap-6 sm:grid-cols-3">
          {SAMPLE_PROS.map((pro, index) => (
            <Reveal key={pro.name} delay={index * 110} className="h-full">
              <div className="landing-card h-full border border-brand-line bg-white p-6">
                <div className="mb-3 flex items-center gap-3">
                  <div className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand-blue text-sm font-bold text-white">
                    {pro.initials}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-brand-ink">{pro.name}</h3>
                    <small className="text-sm text-brand-muted">
                      {pro.trade} · {pro.distance}
                    </small>
                  </div>
                </div>
                <p className="mb-4 text-base font-medium text-brand-muted">{pro.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {pro.tags.map(({ label, color }) => (
                    <span
                      key={label}
                      className={[
                        'inline-flex items-center rounded-full px-3 py-1 text-xs font-bold',
                        color === 'blue'
                          ? 'bg-brand-blue-tint text-brand-blue'
                          : 'bg-brand-red-tint text-brand-red',
                      ].join(' ')}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
