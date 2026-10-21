import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

/* ─── Datos de categorías ──────────────────────────────────────────────── */
const CATS: [string, string][] = [
  ['Plomería',            'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z'],
  ['Electricidad',        'M13 2 4 14h7l-1 8 9-12h-7z'],
  ['Gas',                 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z'],
  ['Pintura',             'M5 4h12v5H5zM17 6.5h2v4h-8v3M10 13h2v7h-2z'],
  ['Carpintería',         'M14 4l6 6-3 3-6-6zM12 9l-8 8 3 3 8-8'],
  ['Albañilería',         'M3 6h8v5H3zM13 6h8v5h-8zM7 13h8v5H7z'],
  ['Cerrajería',          'M8 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 12l8 8M16 16l-2 2M19 19l-2 2'],
  ['Aire acondicionado',  'M12 3v18M4 7.5l16 9M20 7.5l-16 9'],
];

/* ─── Sección Hero ─────────────────────────────────────────────────────── */
function HeroSection() {
  return (
    <div className="py-14 px-4 sm:px-8 lg:px-[72px]">
      <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
        {/* Texto principal */}
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center rounded-full bg-brand-green-tint px-3 py-1 text-xs font-bold text-brand-green-dark">
              Para clientes
            </span>
            <span className="inline-flex items-center rounded-full bg-brand-blue-tint px-3 py-1 text-xs font-bold text-brand-blue">
              Para profesionales de oficio
            </span>
          </div>
          <h1 className="font-heading text-4xl font-bold tracking-tight text-brand-ink leading-tight">
            Del boca a boca a encontrar, al toque, quién te lo resuelve.
          </h1>
          <p className="mt-4 mb-6 text-base text-brand-muted max-w-xl">
            AlToque es la plataforma que conecta a personas que necesitan un arreglo en su casa con
            plomeros, electricistas, gasistas y más profesionales de su zona. Publicá lo que
            necesitás o postulate para trabajar, con pago resguardado de punta a punta.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/registro"
              className="inline-flex items-center justify-center rounded-full bg-brand-green px-6 py-3 text-sm font-bold text-white transition-all hover:brightness-90 active:scale-[.98]"
            >
              Crear cuenta
            </Link>
            <a
              href="#que-es"
              className="inline-flex items-center justify-center rounded-full border border-brand-blue px-6 py-3 text-sm font-bold text-brand-blue bg-transparent transition-all hover:bg-brand-blue-tint active:scale-[.98]"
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
          <h3 className="text-lg font-bold text-brand-ink">Cotizaciones recibidas</h3>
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
                <b className="block text-base font-bold text-brand-ink">Juan P.</b>
                <small className="text-brand-muted text-sm">Plomero, a 1,2 km</small>
              </div>
              <div className="font-heading font-bold text-[22px] text-brand-ink ml-auto">$8.500</div>
            </div>
            <div className="text-brand-green-dark text-sm tracking-widest mt-2 mb-1">
              ★★★★☆ <span className="text-brand-muted tracking-normal ml-1.5 text-sm">4,0</span>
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
                <b className="block text-base font-bold text-brand-ink">Laura M.</b>
                <small className="text-brand-muted text-sm">Plomera, a 2,4 km</small>
              </div>
              <div className="font-heading font-bold text-[22px] text-brand-ink ml-auto">$7.900</div>
            </div>
            <div className="text-brand-green-dark text-sm tracking-widest mt-2 mb-1">
              ★★★★★ <span className="text-brand-muted tracking-normal ml-1.5 text-sm">4,8</span>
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section id="categorias" className="pt-4 pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
          ¿Qué necesitás arreglar?
        </h2>
        <p className="text-base text-brand-muted mb-7">
          Profesionales de distintos oficios, cerca tuyo.
        </p>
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
                'rounded-[18px] border-0 p-[26px_12px] flex flex-col items-center gap-3 font-bold text-base transition-all duration-300',
                i === activeIdx
                  ? 'bg-brand-green text-white -translate-y-1 shadow-[0_8px_20px_rgba(23,128,82,0.22)]'
                  : 'bg-brand-green-tint text-brand-ink hover:-translate-y-0.5',
              ].join(' ')}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={[
                  'w-[34px] h-[34px] fill-none stroke-[1.8] stroke-linecap-round stroke-linejoin-round transition-all duration-300',
                  i === activeIdx ? 'stroke-white' : 'stroke-brand-green-dark',
                ].join(' ')}
              >
                <path d={path} />
              </svg>
              {name}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─── Sección "¿Qué es?" ───────────────────────────────────────────────── */
function WhatIsSection() {
  return (
    <section id="que-es" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
          Una misma plataforma, dos formas de usarla
        </h2>
        <p className="text-base text-brand-muted mb-7 max-w-xl">
          En AlToque conectamos ambos lados del oficio con perfiles claros, reseñas verificadas y
          cobros protegidos.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Caja Cliente */}
          <div className="rounded-[20px] bg-brand-green p-[30px] flex flex-col text-white">
            <span className="self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold mb-3">
              Rol cliente
            </span>
            <h2 className="font-heading text-2xl font-bold text-white mb-4">
              Si necesitás un arreglo en casa
            </h2>
            <ul className="list-none p-0 m-0 grid gap-2.5 text-base mb-6">
              {[
                'Revisá perfiles con experiencia, fotos de trabajos y credenciales.',
                'Recibí y compará cotizaciones antes de decidir.',
                'Pagá con dinero retenido hasta confirmar que quedó todo bien.',
                'Pedí ayuda urgente de profesionales disponibles cerca tuyo.',
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="font-bold" aria-hidden="true">✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to="/registro/cliente"
              className="mt-auto self-start inline-flex items-center justify-center rounded-full bg-white text-[#1a1a1a] px-6 py-3 text-sm font-bold transition-all hover:brightness-95 active:scale-[.98]"
            >
              Registrarme como cliente
            </Link>
          </div>

          {/* Caja Profesional */}
          <div className="rounded-[20px] bg-brand-blue p-[30px] flex flex-col text-white">
            <span className="self-start rounded-full bg-white/20 px-3 py-1 text-xs font-bold mb-3">
              Rol profesional
            </span>
            <h2 className="font-heading text-2xl font-bold text-white mb-4">
              Si ofrecés un oficio
            </h2>
            <ul className="list-none p-0 m-0 grid gap-2.5 text-base mb-6">
              {[
                'Mostrá tu experiencia, matrícula y portfolio a nuevos vecinos.',
                'Recibí solicitudes reales cercanas a tu zona y especialidad.',
                'Construí reputación con calificaciones y reseñas de clientes.',
                'Gestioná presupuestos, contrataciones y cobros en un solo lugar.',
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span className="font-bold" aria-hidden="true">✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <Link
              to="/registro/profesional"
              className="mt-auto self-start inline-flex items-center justify-center rounded-full bg-white text-[#1a1a1a] px-6 py-3 text-sm font-bold transition-all hover:brightness-95 active:scale-[.98]"
            >
              Quiero ofrecer mis servicios
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─── Sección "Cómo funciona" ──────────────────────────────────────────── */
const STEPS = [
  { title: 'Contá qué necesitás',    desc: 'Elegí el oficio, describí el problema y sumá fotos.' },
  { title: 'Compará cotizaciones',   desc: 'Recibís propuestas con precio, tiempo y reputación.' },
  { title: 'Contratá y pagá',        desc: 'El dinero queda retenido en la plataforma hasta que todo esté bien.' },
  { title: 'Confirmá y calificá',    desc: 'Al finalizar se libera el pago y dejás tu reseña.' },
];

function HowItWorksSection() {
  return (
    <section id="como-funciona" className="py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">Cómo funciona</h2>
        <p className="text-base text-brand-muted mb-7">
          Cuatro pasos simples, con el pago protegido de punta a punta.
        </p>
        <ol className="list-none p-0 m-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 [counter-reset:s]">
          {STEPS.map(({ title, desc }) => (
            <li
              key={title}
              className="[counter-increment:s] bg-brand-green-tint rounded-[18px] p-[22px] before:content-[counter(s)] before:flex before:w-[34px] before:h-[34px] before:rounded-full before:bg-brand-green before:text-white before:items-center before:justify-center before:font-bold before:text-sm before:mb-3.5"
            >
              <b className="block text-lg font-bold mb-1 text-brand-ink">{title}</b>
              <span className="text-sm text-brand-muted">{desc}</span>
            </li>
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
    initials: 'LM',
    name: 'Laura M.',
    trade: 'Electricista',
    distance: 'a 2,4 km',
    desc: 'Instalaciones y reparaciones, con fotos de trabajos anteriores.',
    tags: [
      { label: 'Trabajos con fotos', color: 'blue' as const },
      { label: 'Acepta urgencias', color: 'red' as const },
    ],
  },
  {
    initials: 'JP',
    name: 'Juan P.',
    trade: 'Plomero',
    distance: 'a 1,2 km',
    desc: 'Pérdidas, cañerías y destapes. Responde rápido.',
    tags: [{ label: 'Credenciales presentadas', color: 'blue' as const }],
  },
];

function ProfessionalsSection() {
  return (
    <section id="profesionales" className="py-14 bg-brand-ice">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <h2 className="font-heading text-3xl font-bold text-brand-ink mb-2">
          Profesionales en AlToque
        </h2>
        <p className="text-base text-brand-muted mb-7">
          Perfiles de ejemplo para explorar la plataforma.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {SAMPLE_PROS.map((pro) => (
            <div key={pro.name} className="border border-brand-line rounded-[18px] p-5 bg-white">
              <div className="flex gap-3 items-center mb-2.5">
                <div className="w-11 h-11 rounded-full bg-brand-blue flex items-center justify-center flex-none font-bold text-sm text-white">
                  {pro.initials}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-brand-ink">{pro.name}</h3>
                  <small className="text-brand-muted text-sm">{pro.trade} · {pro.distance}</small>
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
          ))}
        </div>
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
      <ProfessionalsSection />
    </div>
  );
}
