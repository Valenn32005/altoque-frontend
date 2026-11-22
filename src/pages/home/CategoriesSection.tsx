import { useEffect, useRef, useState } from 'react';
import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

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

/* ─── Sección Categorías ───────────────────────────────────────────────── */
export function CategoriesSection() {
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
