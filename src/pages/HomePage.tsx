import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HeartHandshake, LifeBuoy, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Reveal } from '../components/home/Reveal';
import { LandingNavbar } from '../components/home/LandingNavbar';
import { LandingFooter } from '../components/home/LandingFooter';
import './home.css';

/* ─── Contenedor común de las secciones ────────────────────────────────── */
const SECTION_PAD = 'px-4 py-20 sm:px-8 lg:py-28';
const INNER = 'mx-auto w-full max-w-[1200px]';

/* ─── Datos de categorías ──────────────────────────────────────────────── */
const CATS: [string, string][] = [
  ['Plomería', 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'],
  ['Electricidad', 'M13 2 4 14h7l-1 8 9-12h-7z'],
  [
    'Gas',
    'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z',
  ],
  ['Pintura', 'M5 4h12v5H5zM17 6.5h2v4h-8v3M10 13h2v7h-2z'],
  ['Carpintería', 'M14 4l6 6-3 3-6-6zM12 9l-8 8 3 3 8-8'],
  ['Albañilería', 'M3 6h8v5H3zM13 6h8v5h-8zM7 13h8v5H7z'],
  [
    'Cerrajería',
    'M8 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 12l8 8M16 16l-2 2M19 19l-2 2',
  ],
  ['Aire acondicionado', 'M12 3v18M4 7.5l16 9M20 7.5l-16 9'],
];

/* ─── Hero a pantalla completa ─────────────────────────────────────────── */
function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="landing-hero relative flex min-h-screen flex-col items-center justify-center px-4 pb-24 pt-28 text-center text-white sm:px-8"
    >
      <h1 id="hero-title" className="landing-hero-title max-w-5xl">
        Resolvelo, al toque.
      </h1>
      <p className="landing-body mt-6 text-lg text-white/90 sm:text-xl">
        Plomeros, electricistas, gasistas y más, cerca tuyo. Con el pago a salvo.
      </p>
      <div className="mt-10 flex w-full max-w-md flex-col gap-4 sm:w-auto sm:max-w-none sm:flex-row">
        <Link
          to="/registro"
          className="landing-btn bg-white text-brand-blue-dark shadow-lg"
        >
          Crear cuenta
        </Link>
        <a href="#que-es" className="landing-btn landing-btn-outline text-white">
          Elegir mi rol
        </a>
      </div>
      <a
        href="#categorias"
        className="landing-scroll-hint absolute bottom-8 text-sm font-semibold text-white/85 hover:text-white"
      >
        Descubrí más <span aria-hidden="true">↓</span>
      </a>
    </section>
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
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-green text-sm font-bold text-white">
            JP
          </div>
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
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-green text-sm font-bold text-white">
            LM
          </div>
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
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-brand-blue text-sm font-bold text-white">
            CR
          </div>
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

function FeaturesSection() {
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

/* ─── Sección Categorías ───────────────────────────────────────────────── */
function CategoriesSection() {
  const [activeIdx, setActiveIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCycle = () => {
    stopCycle();
    timerRef.current = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % CATS.length);
    }, 2200);
  };

  const stopCycle = () => {
    if (timerRef.current) clearInterval(timerRef.current);
  };

  useEffect(() => {
    startCycle();
    return stopCycle;
  }, []);

  return (
    <section id="categorias" className={`bg-brand-ice ${SECTION_PAD}`}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">¿Qué necesitás arreglar?</h2>
          <p className="landing-body mb-10 text-brand-muted">
            Profesionales de distintos oficios, cerca tuyo.
          </p>
        </Reveal>
        <Reveal delay={120}>
          <div
            className="grid grid-cols-2 gap-4 sm:grid-cols-4"
            onMouseEnter={stopCycle}
            onMouseLeave={startCycle}
            onFocus={stopCycle}
            onBlur={startCycle}
          >
            {CATS.map(([name, path], i) => (
              <button
                key={name}
                type="button"
                aria-pressed={i === activeIdx}
                onClick={() => {
                  setActiveIdx(i);
                  startCycle();
                }}
                className={[
                  'flex flex-col items-center gap-3 rounded-[24px] border-0 p-[28px_12px] text-base font-bold transition duration-200 hover:scale-[1.04]',
                  i === activeIdx
                    ? 'bg-brand-green text-white shadow-[0_14px_28px_-10px_rgba(23,128,82,0.45)]'
                    : 'bg-brand-green-tint text-brand-ink',
                ].join(' ')}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className={[
                    'h-[34px] w-[34px] fill-none stroke-[1.8] transition duration-200',
                    i === activeIdx ? 'stroke-white' : 'stroke-brand-green-dark',
                  ].join(' ')}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={path} />
                </svg>
                {name}
              </button>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ─── Sección "¿Qué es?" ───────────────────────────────────────────────── */
function WhatIsSection() {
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
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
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

function HowItWorksSection() {
  return (
    <section id="como-funciona" className={`bg-brand-ice ${SECTION_PAD}`}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">Cómo funciona</h2>
          <p className="landing-body mb-12 text-brand-muted">
            Cuatro pasos para cada lado, con el pago protegido de punta a punta.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-2 lg:gap-20">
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

function PillarsSection() {
  return (
    <section id="seguridad" className={SECTION_PAD}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-12 text-center text-brand-ink">
            Pensado para que estés tranquilo
          </h2>
        </Reveal>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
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

function MoneySection() {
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
        <ol className="m-0 grid list-none grid-cols-1 gap-10 p-0 md:grid-cols-3 md:gap-0">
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

function ProfessionalsSection() {
  return (
    <section id="profesionales" className={SECTION_PAD}>
      <div className={INNER}>
        <Reveal>
          <h2 className="landing-h2 mb-3 text-brand-ink">Profesionales en AlToque</h2>
          <p className="landing-body mb-10 text-brand-muted">
            Perfiles de ejemplo para explorar la plataforma.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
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

/* ─── Banda en movimiento ──────────────────────────────────────────────── */
const MARQUEE_PHRASES = ['¡Sumate!', 'Pedí al toque', 'Ofrecé tu oficio', 'Resolvelo hoy'];

function MarqueeRow({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      aria-hidden={duplicate ? 'true' : undefined}
      className={`flex flex-none items-center ${duplicate ? 'landing-marquee-dup' : ''}`}
    >
      {MARQUEE_PHRASES.map((phrase) => (
        <span
          key={phrase}
          className="whitespace-nowrap px-6 font-heading text-4xl font-extrabold tracking-tight sm:text-6xl"
        >
          {phrase} <span className="opacity-60">·</span>
        </span>
      ))}
    </div>
  );
}

function MarqueeSection() {
  return (
    <section
      aria-label="Sumate a AlToque"
      className="overflow-hidden bg-brand-green py-8 text-white sm:py-10"
    >
      <div className="landing-marquee-track">
        <MarqueeRow />
        <MarqueeRow duplicate />
      </div>
    </section>
  );
}

/* ─── Cierre ───────────────────────────────────────────────────────────── */
function ClosingSection() {
  return (
    <section id="empezar" className={`bg-brand-blue text-white ${SECTION_PAD}`}>
      <div className={`${INNER} text-center`}>
        <Reveal>
          <h2 className="landing-hero-title mx-auto max-w-4xl !text-[clamp(2.5rem,7vw,5rem)]">
            Resolvelo hoy, al toque.
          </h2>
          <p className="landing-body mx-auto mb-10 mt-5 text-lg text-white/85">
            Creá tu cuenta en minutos, ya sea para pedir un arreglo o para
            conseguir tus próximos trabajos.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/registro/cliente"
              className="landing-btn bg-brand-green text-white sm:!px-10 sm:!py-5"
            >
              Pedir un servicio
            </Link>
            <Link
              to="/registro/profesional"
              className="landing-btn bg-brand-paper text-brand-night sm:!px-10 sm:!py-5"
            >
              Ofrecer mi oficio
            </Link>
          </div>
          <p className="mt-8 text-base font-medium text-white/80">
            ¿Ya tenés cuenta?{' '}
            <Link to="/login" className="font-bold text-white underline underline-offset-2">
              Iniciá sesión
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ─── Página principal ─────────────────────────────────────────────────── */
export function HomePage() {
  return (
    <div className="landing">
      <LandingNavbar />
      <HeroSection />
      <FeaturesSection />
      <CategoriesSection />
      <WhatIsSection />
      <HowItWorksSection />
      <PillarsSection />
      <MoneySection />
      <ProfessionalsSection />
      <MarqueeSection />
      <ClosingSection />
      <LandingFooter />
    </div>
  );
}
