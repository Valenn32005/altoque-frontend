import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Reveal } from '../components/home/Reveal';
import './home.css';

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

/* ─── Sección Hero ─────────────────────────────────────────────────────── */
function HeroSection() {
  return (
    <div className="py-14 px-4 sm:px-8 lg:px-[72px]">
      <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
        {/* Texto principal */}
        <div>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-brand-ink leading-[1.08] sm:text-5xl lg:text-6xl [text-wrap:balance]">
            Del boca a boca a encontrar, al toque, quién te lo resuelve.
          </h1>
          <p className="mt-5 mb-7 text-base text-brand-muted max-w-xl sm:text-lg">
            AlToque es la plataforma que conecta a personas que necesitan un
            arreglo en su casa con plomeros, electricistas, gasistas y más
            profesionales de su zona. Publicá lo que necesitás o postulate para
            trabajar, con pago resguardado de punta a punta.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/registro"
              className="inline-flex items-center justify-center rounded-full bg-brand-green px-6 py-3 text-sm font-bold text-white transition hover:brightness-90 active:scale-[.98]"
            >
              Crear cuenta
            </Link>
            <a
              href="#que-es"
              className="inline-flex items-center justify-center rounded-full border border-brand-blue px-6 py-3 text-sm font-bold text-brand-blue bg-transparent transition hover:bg-brand-blue-tint active:scale-[.98]"
            >
              Elegir mi rol
            </a>
          </div>
        </div>

        {/* Panel de ejemplo: cotizaciones */}
        <div
          className="rounded-[20px] bg-brand-green-tint p-[22px]"
          aria-label="Ejemplo de cotizaciones recibidas"
        >
          <h3 className="text-lg font-bold text-brand-ink">
            Cotizaciones recibidas
          </h3>
          <p className="text-sm text-brand-muted mt-1 mb-3">
            Pérdida de agua en la cocina · Publicada hoy, a 1,2 km
          </p>

          {/* Cotización 1 */}
          <div className="bg-white rounded-2xl p-4 mt-3 border border-brand-line">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-brand-green flex items-center justify-center flex-none font-bold text-sm text-white">
                JP
              </div>
              <div className="flex-1 min-w-0">
                <b className="block text-base font-bold text-brand-ink">
                  Juan P.
                </b>
                <small className="text-brand-muted text-sm">
                  Plomero, a 1,2 km
                </small>
              </div>
              <div className="font-heading font-bold text-[22px] text-brand-ink ml-auto">
                $8.500
              </div>
            </div>
            <div className="text-brand-green-dark text-sm tracking-widest mt-2 mb-1">
              ★★★★☆{' '}
              <span className="text-brand-muted tracking-normal ml-1.5 text-sm">
                4,0
              </span>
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

          {/* Cotización 2 */}
          <div className="bg-white rounded-2xl p-4 mt-3 border border-brand-line">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-brand-green flex items-center justify-center flex-none font-bold text-sm text-white">
                LM
              </div>
              <div className="flex-1 min-w-0">
                <b className="block text-base font-bold text-brand-ink">
                  Laura M.
                </b>
                <small className="text-brand-muted text-sm">
                  Plomera, a 2,4 km
                </small>
              </div>
              <div className="font-heading font-bold text-[22px] text-brand-ink ml-auto">
                $7.900
              </div>
            </div>
            <div className="text-brand-green-dark text-sm tracking-widest mt-2 mb-1">
              ★★★★★{' '}
              <span className="text-brand-muted tracking-normal ml-1.5 text-sm">
                4,8
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-xs font-bold text-brand-blue">
                Trabajos con fotos
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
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
    <section id="categorias" className="bg-brand-ice py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <Reveal>
          <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
            ¿Qué necesitás arreglar?
          </h2>
          <p className="text-base text-brand-muted mb-7">
            Profesionales de distintos oficios, cerca tuyo.
          </p>
        </Reveal>
        <Reveal delay={120}>
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-4"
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
                  'rounded-[18px] border-0 p-[26px_12px] flex flex-col items-center gap-3 font-bold text-base transition duration-300',
                  i === activeIdx
                    ? 'bg-brand-green text-white -translate-y-1 shadow-[0_8px_20px_rgba(23,128,82,0.22)]'
                    : 'bg-brand-green-tint text-brand-ink hover:-translate-y-0.5',
                ].join(' ')}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  className={[
                    'w-[34px] h-[34px] fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round transition duration-300',
                    i === activeIdx
                      ? 'stroke-white'
                      : 'stroke-brand-green-dark',
                  ].join(' ')}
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
    <section id="que-es" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <Reveal>
          <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
            Una misma plataforma, dos formas de usarla
          </h2>
          <p className="text-base text-brand-muted mb-7 max-w-xl">
            En AlToque conectamos ambos lados del oficio con perfiles claros,
            reseñas verificadas y cobros protegidos.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Caja Cliente */}
          <Reveal className="h-full">
            <div className="h-full rounded-[20px] bg-brand-green p-[30px] flex flex-col text-white shadow-[0_20px_40px_-24px_rgba(17,102,63,0.6)]">
              <span className="self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold mb-3">
                Rol cliente
              </span>
              <h3 className="font-heading text-2xl font-bold text-white mb-4">
                Si necesitás un arreglo en casa
              </h3>
              <ul className="list-none p-0 m-0 grid gap-2.5 text-base mb-6">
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
                className="mt-auto self-start inline-flex items-center justify-center rounded-full bg-brand-paper text-brand-night px-6 py-3 text-sm font-bold transition hover:brightness-95 active:scale-[.98]"
              >
                Registrarme como cliente
              </Link>
            </div>
          </Reveal>

          {/* Caja Profesional */}
          <Reveal className="h-full" delay={140}>
            <div className="h-full rounded-[20px] bg-brand-blue p-[30px] flex flex-col text-white shadow-[0_20px_40px_-24px_rgba(3,92,151,0.6)]">
              <span className="self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold mb-3">
                Rol profesional
              </span>
              <h3 className="font-heading text-2xl font-bold text-white mb-4">
                Si ofrecés un oficio
              </h3>
              <ul className="list-none p-0 m-0 grid gap-2.5 text-base mb-6">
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
                className="mt-auto self-start inline-flex items-center justify-center rounded-full bg-brand-paper text-brand-night px-6 py-3 text-sm font-bold transition hover:brightness-95 active:scale-[.98]"
              >
                Quiero ofrecer mis servicios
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
          className="relative flex gap-4 pb-7 last:pb-0"
        >
          {index < steps.length - 1 && (
            <span
              aria-hidden="true"
              className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5 bg-brand-line"
            />
          )}
          <span
            aria-hidden="true"
            className={`relative z-10 flex h-9 w-9 flex-none items-center justify-center rounded-full text-sm font-bold text-white ${dot}`}
          >
            {index + 1}
          </span>
          <div className="pt-1">
            <b className="block text-lg font-bold text-brand-ink">{title}</b>
            <span className="text-sm text-brand-muted">{desc}</span>
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

function HowItWorksSection() {
  return (
    <section id="como-funciona" className="bg-brand-ice py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <Reveal>
          <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
            Cómo funciona
          </h2>
          <p className="text-base text-brand-muted mb-9">
            Cuatro pasos para cada lado, con el pago protegido de punta a punta.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <h3 className="mb-6 font-heading text-xl font-bold text-brand-green-dark">
              Si necesitás un servicio
            </h3>
            <Timeline steps={CLIENT_STEPS} tone="green" />
          </div>
          <div>
            <h3 className="mb-6 font-heading text-xl font-bold text-brand-blue">
              Si ofrecés un oficio
            </h3>
            <Timeline steps={PROFESSIONAL_STEPS} tone="blue" />
          </div>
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
    <section id="pago-resguardado" className="bg-brand-night py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <Reveal>
          <h2 className="font-heading text-3xl font-bold sm:text-4xl [text-wrap:balance]">
            Tu plata, resguardada hasta que todo esté bien
          </h2>
          <p className="mt-3 mb-12 max-w-2xl text-base text-white/75 sm:text-lg">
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
                        ? 'bg-amber-400'
                        : 'bg-brand-paper'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`h-px flex-1 bg-white/25 ${index === 2 ? 'md:hidden' : ''}`}
                />
              </div>
              <p className="font-heading text-2xl font-bold">{stage.state}</p>
              <h3 className="mt-1 text-base font-bold text-white">
                {stage.title}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-white/70">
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
    <section id="profesionales" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <Reveal>
          <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
            Profesionales en AlToque
          </h2>
          <p className="text-base text-brand-muted mb-7">
            Perfiles de ejemplo para explorar la plataforma.
          </p>
        </Reveal>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {SAMPLE_PROS.map((pro, index) => (
            <Reveal key={pro.name} delay={index * 110} className="h-full">
              <div className="h-full border border-brand-line rounded-[18px] p-5 bg-white shadow-sm">
                <div className="flex gap-3 items-center mb-2.5">
                  <div className="w-11 h-11 rounded-full bg-brand-blue flex items-center justify-center flex-none font-bold text-sm text-white">
                    {pro.initials}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-brand-ink">
                      {pro.name}
                    </h3>
                    <small className="text-brand-muted text-sm">
                      {pro.trade} · {pro.distance}
                    </small>
                  </div>
                </div>
                <p className="text-sm text-brand-muted mb-3">{pro.desc}</p>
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

/* ─── Cierre ───────────────────────────────────────────────────────────── */
function ClosingSection() {
  return (
    <section id="empezar" className="bg-brand-blue py-16 text-white">
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-8">
        <Reveal>
          <h2 className="mx-auto max-w-3xl font-heading text-3xl font-bold sm:text-4xl [text-wrap:balance]">
            Resolvelo hoy, al toque.
          </h2>
          <p className="mx-auto mt-3 mb-8 max-w-xl text-base text-white/80 sm:text-lg">
            Creá tu cuenta en minutos, ya sea para pedir un arreglo o para
            conseguir tus próximos trabajos.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/registro/cliente"
              className="inline-flex items-center justify-center rounded-full bg-brand-green px-7 py-3.5 text-sm font-bold text-white transition hover:brightness-90 active:scale-[.98]"
            >
              Pedir un servicio
            </Link>
            <Link
              to="/registro/profesional"
              className="inline-flex items-center justify-center rounded-full bg-brand-paper px-7 py-3.5 text-sm font-bold text-brand-night transition hover:brightness-95 active:scale-[.98]"
            >
              Ofrecer mi oficio
            </Link>
          </div>
          <p className="mt-6 text-sm text-white/75">
            ¿Ya tenés cuenta?{' '}
            <Link
              to="/login"
              className="font-bold text-white underline underline-offset-2"
            >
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
    <div>
      <HeroSection />
      <CategoriesSection />
      <WhatIsSection />
      <HowItWorksSection />
      <MoneySection />
      <ProfessionalsSection />
      <ClosingSection />
    </div>
  );
}
