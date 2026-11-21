import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Zap } from 'lucide-react';
import { tourStepsFor } from './tourSteps';
import type { TourStep, TourTarget } from './tourSteps';
import type { TourRole } from '../../utils/guidedTour';
import './tour.css';

interface GuidedTourProps {
  readonly role: TourRole;
  /** Se invoca al terminar o saltear el recorrido. */
  readonly onClose: () => void;
}

interface Box {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

const CARD_WIDTH = 340;
const GAP = 16;
const MARGIN = 12;
const BUBBLE = 38;
/** Qué tan oculto queda lo que todavía no se descubrió (más alto = más oscuro). */
const DIM_OPACITY = 0.88;
const BLUR_PX = 7;
const CORNER = 14;

/** Rectángulo redondeado como subtrayecto de un path SVG. */
function roundedRectPath(box: Box): string {
  const x = box.left - 4;
  const y = box.top - 4;
  const w = box.width + 8;
  const h = box.height + 8;
  const r = Math.min(CORNER, w / 2, h / 2);
  return (
    `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}` +
    `A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

/** Busca el elemento a resaltar: un botón del menú lateral o una sección marcada del dashboard. */
function findTarget(target: TourTarget): HTMLElement | null {
  if ('nav' in target) {
    const nav = document.querySelector('nav[aria-label="Navegación principal"]');
    if (!nav) return null;
    return (
      Array.from(nav.querySelectorAll<HTMLElement>('a[aria-label]')).find(
        (element) => element.getAttribute('aria-label') === target.nav,
      ) ?? null
    );
  }
  return document.querySelector<HTMLElement>(`[data-tour="${target.section}"]`);
}

function boxOf(target: TourTarget | undefined): Box | null {
  if (!target) return null;
  const rect = findTarget(target)?.getBoundingClientRect();
  if (!rect || rect.width === 0 || rect.height === 0) return null;
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height };
}

/** Solo se recorren los pasos cuyo elemento está en pantalla (el menú puede estar oculto, etc.). */
function usableSteps(role: TourRole): readonly TourStep[] {
  return tourStepsFor(role).filter((step) => !step.target || boxOf(step.target) !== null);
}

/**
 * Recorrido guiado de primer ingreso. La pantalla se atenúa y una burbuja con el rayo de AlToque
 * va de botón en botón (y de sección en sección) despejándolos: lo que ya viste queda nítido, así
 * se ve el avance. Si un elemento no está visible, su paso se omite.
 */
export function GuidedTour({ role, onClose }: GuidedTourProps) {
  const [steps] = useState<readonly TourStep[]>(() => usableSteps(role));
  const [index, setIndex] = useState(0);
  const [boxes, setBoxes] = useState<ReadonlyArray<Box | null>>([]);
  const [cardHeight, setCardHeight] = useState(240);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const maskId = useId();
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const accent = role === 'PROFESSIONAL' ? 'bg-brand-blue' : 'bg-brand-green';
  const accentBorder = role === 'PROFESSIONAL' ? 'border-brand-blue' : 'border-brand-green';

  const measure = useCallback(() => {
    setBoxes(steps.slice(0, index + 1).map((item) => boxOf(item.target)));
  }, [steps, index]);

  // Lleva el elemento actual a la vista y lo mide.
  useLayoutEffect(() => {
    if (step.target) {
      findTarget(step.target)?.scrollIntoView?.({ block: 'nearest' });
    }
    measure();
    if (cardRef.current) setCardHeight(cardRef.current.offsetHeight);
  }, [measure, step]);

  useEffect(() => {
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [measure]);

  useEffect(() => {
    nextRef.current?.focus();
  }, [index]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowRight') {
        setIndex((current) => Math.min(current + 1, steps.length - 1));
      }
      if (event.key === 'ArrowLeft') {
        setIndex((current) => Math.max(current - 1, 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, steps.length]);

  const current = boxes[index] ?? null;
  const cleared = boxes.filter((box): box is Box => box !== null);
  const viewportW = typeof window === 'undefined' ? 1024 : window.innerWidth;
  const viewportH = typeof window === 'undefined' ? 768 : window.innerHeight;
  const cardW = Math.min(CARD_WIDTH, viewportW - MARGIN * 2);
  const isNav = step.target !== undefined && 'nav' in step.target;

  // Capa desenfocada con "agujeros" en lo ya descubierto (el desenfoque no se puede enmascarar con SVG).
  const blurClip = `path(evenodd, 'M0 0H${viewportW}V${viewportH}H0Z${cleared.map(roundedRectPath).join('')}')`;

  let cardStyle: React.CSSProperties;
  if (current && isNav && current.left + current.width + GAP + cardW + MARGIN <= viewportW) {
    cardStyle = {
      top: Math.min(Math.max(MARGIN, current.top - 8), Math.max(MARGIN, viewportH - cardHeight - MARGIN)),
      left: current.left + current.width + GAP,
      width: cardW,
    };
  } else if (current) {
    const below = current.top + current.height + GAP;
    const top = below + cardHeight <= viewportH - MARGIN ? below : Math.max(MARGIN, current.top - cardHeight - GAP);
    cardStyle = {
      top,
      left: Math.min(Math.max(MARGIN, current.left), Math.max(MARGIN, viewportW - cardW - MARGIN)),
      width: cardW,
    };
  } else {
    cardStyle = {
      top: Math.max(MARGIN, (viewportH - cardHeight) / 2),
      left: Math.max(MARGIN, (viewportW - cardW) / 2),
      width: cardW,
    };
  }

  const bubbleStyle: React.CSSProperties | null = current
    ? {
        left: Math.min(Math.max(4, current.left + current.width - BUBBLE * 0.6), viewportW - BUBBLE - 4),
        top: Math.max(4, current.top - BUBBLE * 0.45),
      }
    : null;

  return (
    <div data-testid="guided-tour" className="fixed inset-0 z-[70]">
      {/* Lo que todavía no se descubrió queda desenfocado y casi invisible. */}
      <div
        aria-hidden="true"
        data-testid="tour-blur"
        className="pointer-events-none absolute inset-0"
        style={{
          clipPath: blurClip,
          WebkitClipPath: blurClip,
          backdropFilter: `blur(${BLUR_PX}px)`,
          WebkitBackdropFilter: `blur(${BLUR_PX}px)`,
        }}
      />
      {/* La pantalla se atenúa; cada sección ya visitada queda despejada. */}
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          <mask id={maskId}>
            <rect width="100%" height="100%" fill="white" />
            {cleared.map((box, position) => (
              <rect
                key={`${position}-${box.top}-${box.left}`}
                data-testid="tour-cleared"
                className="tour-clear"
                x={box.left - 4}
                y={box.top - 4}
                width={box.width + 8}
                height={box.height + 8}
                rx={CORNER}
                fill="black"
              />
            ))}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill={`rgba(0,0,0,${DIM_OPACITY})`} mask={`url(#${maskId})`} />
        {current && (
          <rect
            x={current.left - 4}
            y={current.top - 4}
            width={current.width + 8}
            height={current.height + 8}
            rx={CORNER}
            fill="none"
            stroke="rgba(255,255,255,0.95)"
            strokeWidth={2.5}
          />
        )}
      </svg>
      {/* Bloquea los clics sobre la app mientras dura el recorrido. */}
      <div aria-hidden="true" className="absolute inset-0" />

      {current && (
        <div
          key={`ripple-${index}`}
          aria-hidden="true"
          data-testid="tour-ripple"
          className="tour-ripple pointer-events-none absolute rounded-full border-2 border-white"
          style={{
            width: Math.max(current.width, current.height),
            height: Math.max(current.width, current.height),
            left: current.left + current.width / 2 - Math.max(current.width, current.height) / 2,
            top: current.top + current.height / 2 - Math.max(current.width, current.height) / 2,
          }}
        />
      )}

      {bubbleStyle && (
        <div
          aria-hidden="true"
          data-testid="tour-bubble"
          className="tour-bubble pointer-events-none absolute"
          style={{ ...bubbleStyle, width: BUBBLE, height: BUBBLE }}
        >
          <div
            className={`tour-bubble-inner flex h-full w-full items-center justify-center rounded-full text-white shadow-lg ${accent}`}
          >
            <Zap className="h-5 w-5" aria-hidden="true" />
          </div>
        </div>
      )}

      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="guided-tour-title"
        className={`tour-card absolute rounded-card border-2 bg-white p-4 text-brand-ink shadow-xl ${accentBorder}`}
        style={cardStyle}
      >
        <p className="text-xs font-semibold text-brand-muted">
          Paso {index + 1} de {steps.length}
        </p>
        <h2 id="guided-tour-title" className="mt-1 font-heading text-lg font-bold">
          {step.title}
        </h2>
        <p className="mt-1 text-sm text-brand-muted">{step.description}</p>
        <ul className="mb-4 mt-2 list-disc space-y-0.5 pl-5 text-sm">
          {step.bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>

        <div className="flex items-center justify-between gap-2">
          <div className="flex max-w-[110px] flex-wrap gap-1" aria-hidden="true">
            {steps.map((_, dot) => (
              <span
                key={dot}
                className={`h-1.5 w-1.5 rounded-full ${dot <= index ? accent : 'bg-brand-line'}`}
              />
            ))}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-brand-muted transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
            >
              Saltar
            </button>
            {index > 0 && (
              <button
                type="button"
                onClick={() => setIndex((value) => value - 1)}
                className="rounded-lg border border-brand-line px-3 py-1.5 text-sm font-medium transition hover:bg-brand-ice focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              >
                Anterior
              </button>
            )}
            <button
              ref={nextRef}
              type="button"
              onClick={() => (isLast ? onClose() : setIndex((value) => value + 1))}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold text-white transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue ${accent}`}
            >
              {isLast ? 'Empezar' : 'Siguiente'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
