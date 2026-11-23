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
          className="relative flex gap-2.5 pb-6 last:pb-0 sm:gap-4 sm:pb-8"
        >
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 bg-brand-line sm:left-[19px] sm:top-10 sm:h-[calc(100%-2.5rem)]"
            />
          )}
          <span
            aria-hidden="true"
            className={`relative z-10 flex h-7 w-7 flex-none items-center justify-center rounded-full text-xs font-bold text-white sm:h-10 sm:w-10 sm:text-sm ${dot}`}
          >
            {index + 1}
          </span>
          <div className="min-w-0 pt-0.5 sm:pt-1.5">
            <b className="block text-[13px] font-bold leading-snug text-brand-ink sm:text-lg">{title}</b>
            <span className="text-[12px] font-medium leading-snug text-brand-muted sm:text-base">{desc}</span>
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
        <div className="grid grid-cols-2 gap-4 sm:gap-8 lg:gap-20">
          <div>
            <h3 className="mb-5 font-heading text-base font-bold leading-snug text-brand-green-dark sm:mb-7 sm:text-xl">
              Si necesitás un servicio
            </h3>
            <Timeline steps={CLIENT_STEPS} tone="green" />
          </div>
          <div>
            <h3 className="mb-5 font-heading text-base font-bold leading-snug text-brand-blue sm:mb-7 sm:text-xl">
              Si ofrecés un oficio
            </h3>
            <Timeline steps={PROFESSIONAL_STEPS} tone="blue" />
          </div>
        </div>
      </div>
    </section>
  );
}
