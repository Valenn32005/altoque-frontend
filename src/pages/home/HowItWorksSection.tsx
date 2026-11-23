import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

/* ─── Sección "Cómo funciona" ──────────────────────────────────────────── */
const CLIENT_STEPS = [
  {
    title: 'Contá qué necesitás',
    desc: 'Elegí el oficio, describí el problema y sumá fotos.',
  },
  {
    title: 'Compará cotizaciones',
    desc: 'Recibís propuestas con precio, tiempo y reputación.',
  },
  {
    title: 'Contratá y pagá',
    desc: 'El dinero queda retenido en la plataforma hasta que todo esté bien.',
  },
  {
    title: 'Confirmá y calificá',
    desc: 'Al finalizar se libera el pago y dejás tu reseña.',
  },
];

const PROFESSIONAL_STEPS = [
  {
    title: 'Armá tu perfil',
    desc: 'Sumá tus oficios, matrícula y fotos de trabajos anteriores.',
  },
  {
    title: 'Recibí solicitudes',
    desc: 'Te llegan pedidos reales cerca de tu zona y de tu especialidad.',
  },
  {
    title: 'Enviá tu cotización',
    desc: 'Proponé precio y tiempo, y el cliente compara con otras ofertas.',
  },
  {
    title: 'Trabajá y cobrá',
    desc: 'Cuando el cliente confirma, el pago se acredita en tu cuenta bancaria.',
  },
];

function Timeline({
  steps,
  tone,
}: {
  steps: readonly { title: string; desc: string }[];
  tone: 'green' | 'blue';
}) {
  const dot = tone === 'green' ? 'bg-brand-green' : 'bg-brand-blue';
  return (
    <ol className="m-0 list-none p-0">
      {steps.map(({ title, desc }, index) => (
        <Reveal
          as="li"
          key={title}
          delay={index * 110}
          className="relative flex gap-4 pb-8 last:pb-0"
        >
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 bg-brand-line"
            />
          )}
          <span
            aria-hidden="true"
            className={`relative z-10 flex h-10 w-10 flex-none items-center justify-center rounded-full text-sm font-bold text-white ${dot}`}
          >
            {index + 1}
          </span>
          <div className="pt-1.5">
            <b className="block text-lg font-bold text-brand-ink">{title}</b>
            <span className="text-base font-medium text-brand-muted">{desc}</span>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

export function HowItWorksSection() {
  return (
    <section id="como-funciona" className={`bg-brand-ice ${SECTION_PAD}`}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">Cómo funciona</h2>
          <p className="landing-body mb-12 text-brand-muted">
            Cuatro pasos para cada lado, con el pago protegido de punta a punta.
          </p>
        </Reveal>
        <div className="snap-row grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-20">
          <div>
            <h3 className="mb-7 font-heading text-xl font-bold text-brand-green-dark">
              Si necesitás un servicio
            </h3>
            <Timeline steps={CLIENT_STEPS} tone="green" />
          </div>
          <div>
            <h3 className="mb-7 font-heading text-xl font-bold text-brand-blue">
              Si ofrecés un oficio
            </h3>
            <Timeline steps={PROFESSIONAL_STEPS} tone="blue" />
          </div>
        </div>
      </div>
    </section>
  );
}
