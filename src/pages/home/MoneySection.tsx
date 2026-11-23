import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

/* ─── Sección "Pago resguardado" ───────────────────────────────────────── */
const MONEY_STAGES = [
  {
    state: 'Retenido',
    title: 'Pagás y el dinero queda guardado',
    desc: 'AlToque lo retiene. El profesional todavía no lo cobra, así que tu plata no corre riesgo.',
  },
  {
    state: 'En revisión',
    title: 'Se hace el trabajo',
    desc: 'Confirmás que quedó todo bien. Si algo no salió como esperabas, podés iniciar un reclamo antes de que se libere el pago.',
  },
  {
    state: 'Liberado',
    title: 'El profesional cobra',
    desc: 'Con tu confirmación, el pago se acredita en la cuenta bancaria del profesional.',
  },
];

export function MoneySection() {
  return (
    <section id="pago-resguardado" className={`bg-brand-night text-white ${SECTION_PAD}`}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 max-w-3xl">
            Tu plata, resguardada hasta que todo esté bien
          </h2>
          <p className="landing-body mb-14 mt-4 text-white/75">
            Nadie cobra antes de tiempo ni paga a ciegas: el dinero pasa por
            tres estados, siempre a la vista de los dos.
          </p>
        </Reveal>
        <ol className="snap-row m-0 grid list-none grid-cols-1 gap-10 p-0 md:grid-cols-3 md:gap-0">
          {MONEY_STAGES.map((stage, index) => (
            <Reveal
              as="li"
              key={stage.state}
              delay={index * 140}
              className="relative md:pr-8"
            >
              <div className="mb-5 flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`h-3.5 w-3.5 flex-none rounded-full ${
                    index === 2
                      ? 'bg-brand-green'
                      : index === 1
                        ? 'bg-brand-warning'
                        : 'bg-brand-paper'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`h-px flex-1 bg-white/25 ${index === 2 ? 'md:hidden' : ''}`}
                />
              </div>
              <p className="font-heading text-2xl font-bold">{stage.state}</p>
              <h3 className="mt-1 text-base font-bold text-white">{stage.title}</h3>
              <p className="mt-2 max-w-xs text-base font-medium leading-relaxed text-white/70">
                {stage.desc}
              </p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
