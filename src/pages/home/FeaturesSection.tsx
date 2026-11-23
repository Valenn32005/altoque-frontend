import { ArrowRight } from 'lucide-react';
import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';
import juanPhoto from '../../assets/people/juan.webp';
import lauraPhoto from '../../assets/people/laura.webp';
import carlosPhoto from '../../assets/people/carlos.webp';

function PersonPhoto({ src, name }: { src: string; name: string }) {
  return (
    <img
      src={src}
      alt={`Foto de ${name}`}
      width={44}
      height={44}
      loading="lazy"
      className="h-11 w-11 flex-none rounded-full object-cover"
    />
  );
}

/* ─── Fila de feature: imagen a un lado, texto al otro ─────────────────── */
function FeatureRow({
  id,
  title,
  text,
  linkLabel,
  linkHref,
  reverse = false,
  tone,
  children,
}: {
  id?: string;
  title: string;
  text: string;
  linkLabel: string;
  linkHref: string;
  reverse?: boolean;
  tone: 'green' | 'blue';
  children: React.ReactNode;
}) {
  const linkTone = tone === 'green' ? 'text-brand-green-dark' : 'text-brand-blue';
  return (
    <div
      id={id}
      className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-20"
    >
      <Reveal className={reverse ? 'lg:order-2' : ''}>
        <h2 className="landing-h2 text-brand-ink">{title}</h2>
        <p className="landing-body mt-5 text-brand-muted">{text}</p>
        <a
          href={linkHref}
          className={`mt-6 inline-flex items-center gap-2 font-bold ${linkTone} hover:underline`}
        >
          {linkLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </Reveal>
      <Reveal delay={120} className={reverse ? 'lg:order-1' : ''}>
        {children}
      </Reveal>
    </div>
  );
}

/* ─── Panel de ejemplo: cotizaciones (antes vivía en el hero) ──────────── */
function QuotesPanel() {
  return (
    <div
      className="rounded-[32px] bg-brand-green-tint p-6 sm:p-8"
      aria-label="Ejemplo de cotizaciones recibidas"
    >
      <h3 className="text-lg font-bold text-brand-ink">Cotizaciones recibidas</h3>
      <p className="mb-3 mt-1 text-sm font-medium text-brand-muted">
        Pérdida de agua en la cocina · Publicada hoy, a 1,2 km
      </p>

      <div className="landing-card mt-3 border border-brand-line bg-white p-4">
        <div className="flex items-center gap-3">
          <PersonPhoto src={juanPhoto} name="Juan P." />
          <div className="min-w-0 flex-1">
            <b className="block text-base font-bold text-brand-ink">Juan P.</b>
            <small className="text-sm text-brand-muted">Plomero, a 1,2 km</small>
          </div>
          <div className="ml-auto font-heading text-[22px] font-bold text-brand-ink">
            $8.500
          </div>
        </div>
        <div className="mb-1 mt-2 text-sm tracking-widest text-brand-green-dark">
          ★★★★☆ <span className="ml-1.5 tracking-normal text-brand-muted">4,0</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-xs font-bold text-brand-blue">
            Credenciales presentadas
          </span>
          <span className="inline-flex items-center rounded-full bg-brand-red-tint px-3 py-1 text-xs font-bold text-brand-red">
            Acepta urgencias
          </span>
        </div>
      </div>

      <div className="landing-card mt-3 border border-brand-line bg-white p-4">
        <div className="flex items-center gap-3">
          <PersonPhoto src={lauraPhoto} name="Laura M." />
          <div className="min-w-0 flex-1">
            <b className="block text-base font-bold text-brand-ink">Laura M.</b>
            <small className="text-sm text-brand-muted">Plomera, a 2,4 km</small>
          </div>
          <div className="ml-auto font-heading text-[22px] font-bold text-brand-ink">
            $7.900
          </div>
        </div>
        <div className="mb-1 mt-2 text-sm tracking-widest text-brand-green-dark">
          ★★★★★ <span className="ml-1.5 tracking-normal text-brand-muted">4,8</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-xs font-bold text-brand-blue">
            Trabajos con fotos
          </span>
        </div>
      </div>
    </div>
  );
}

/* ─── Panel de ejemplo: urgencia ───────────────────────────────────────── */
function UrgentPanel() {
  return (
    <div
      className="rounded-[32px] bg-brand-blue-tint p-6 sm:p-8"
      aria-label="Ejemplo de solicitud urgente"
    >
      <span className="inline-flex items-center rounded-full bg-brand-red-tint px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-red">
        Urgente
      </span>
      <h3 className="mt-3 text-lg font-bold text-brand-ink">Se me trabó la cerradura</h3>
      <p className="mb-3 mt-1 text-sm font-medium text-brand-muted">
        Disponibilidad: lo antes posible
      </p>
      <div className="landing-card mt-3 border border-brand-line bg-white p-4">
        <div className="flex items-center gap-3">
          <PersonPhoto src={carlosPhoto} name="Carlos R." />
          <div className="min-w-0 flex-1">
            <b className="block text-base font-bold text-brand-ink">Carlos R.</b>
            <small className="text-sm text-brand-muted">Cerrajero, a 2,1 km</small>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-xs font-bold text-brand-blue">
            Credenciales presentadas
          </span>
          <span className="inline-flex items-center rounded-full bg-brand-red-tint px-3 py-1 text-xs font-bold text-brand-red">
            Acepta urgencias
          </span>
        </div>
      </div>
    </div>
  );
}

export function FeaturesSection() {
  return (
    <section id="features" className={`bg-white ${SECTION_PAD}`}>
      <div className={`${INNER} grid gap-24 lg:gap-32`}>
        <FeatureRow
          title="Compará cotizaciones, sin vueltas"
          text="Publicás lo que necesitás y te llegan propuestas con precio, tiempo y reputación. Elegís vos."
          linkLabel="Saber más"
          linkHref="#como-funciona"
          tone="green"
        >
          <QuotesPanel />
        </FeatureRow>
        <FeatureRow
          title="¿Es urgente? Ya fue."
          text="Pedí ayuda a profesionales que aceptan urgencias y están cerca tuyo, para esas veces que no se puede esperar."
          linkLabel="Saber más"
          linkHref="#que-es"
          reverse
          tone="blue"
        >
          <UrgentPanel />
        </FeatureRow>
      </div>
    </section>
  );
}
