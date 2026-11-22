import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AssistantMascot } from '../assistant/AssistantMascot';
import { tourStepsFor } from './tourSteps';
import type { TourStep, TourTarget } from './tourSteps';
import type { TourRole } from '../../utils/guidedTour';
import { TOUR_BLUR_PX, TOUR_DIM_OPACITY } from './tourBackdrop';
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

const GAP = 16;
const MARGIN = 12;
const CORNER = 14;
/** Zapi, con la burbuja de cómic a su costado. */
const ZAPI = 96;
const BUBBLE_WIDTH = 300;
const ZAPI_BUBBLE_GAP = 8;
const GROUP_WIDTH = ZAPI + ZAPI_BUBBLE_GAP + BUBBLE_WIDTH;
/** Por debajo de este ancho no entra Zapi al lado de la burbuja: se apilan. */
const SIDE_BY_SIDE_MIN_VIEWPORT = 600;
/** En modo apilado, lo que Zapi sobresale por encima de la burbuja. */
const STACKED_HANG = 82;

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
 * Recorrido guiado de primer ingreso. La pantalla se atenúa y Zapi, la mascota de AlToque, va de
 * botón en botón (y de sección en sección) con una burbuja de cómic a su costado. Solo queda
 * despejado lo que Zapi está explicando: lo que ya explicó se vuelve a apagar. Si un elemento no
 * está visible, su paso se omite.
 */
export function GuidedTour({ role, onClose }: GuidedTourProps) {
  const [steps, setSteps] = useState<readonly TourStep[] | null>(null);

  // Los pasos se calculan recién cuando el menú y el dashboard ya están en pantalla (al cargar la
  // página con el recorrido pendiente, durante el primer render todavía no existen). Es un efecto
  // de layout: corre antes de pintar, así no hay un cuadro intermedio.
  useLayoutEffect(() => {
    setSteps(usableSteps(role));
  }, [role]);

  if (steps === null) {
    return null;
  }
  return <TourBody role={role} steps={steps} onClose={onClose} />;
}

interface TourBodyProps extends GuidedTourProps {
  readonly steps: readonly TourStep[];
}

function TourBody({ role, steps, onClose }: TourBodyProps) {
  const [index, setIndex] = useState(0);
  const [current, setCurrent] = useState<Box | null>(null);
  const [groupHeight, setGroupHeight] = useState(240);
  const groupRef = useRef<HTMLDivElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const maskId = useId();
  const step = steps[index];
  const isLast = index === steps.length - 1;
  const accent = role === 'PROFESSIONAL' ? 'bg-brand-blue' : 'bg-brand-green';
  const accentBorder = role === 'PROFESSIONAL' ? 'border-brand-blue' : 'border-brand-green';

  const measure = useCallback(() => {
    setCurrent(boxOf(steps[index].target));
  }, [steps, index]);

  // Lleva el elemento actual a la vista y lo mide.
  useLayoutEffect(() => {
    if (step.target) {
      findTarget(step.target)?.scrollIntoView?.({ block: 'nearest' });
    }
    measure();
    if (groupRef.current) setGroupHeight(groupRef.current.offsetHeight);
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
        setIndex((value) => Math.min(value + 1, steps.length - 1));
      }
      if (event.key === 'ArrowLeft') {
        setIndex((value) => Math.max(value - 1, 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, steps.length]);

  // Solo la sección actual queda despejada; las ya explicadas vuelven a apagarse.
  const cleared: readonly Box[] = current ? [current] : [];
  const viewportW = typeof window === 'undefined' ? 1024 : window.innerWidth;
  const viewportH = typeof window === 'undefined' ? 768 : window.innerHeight;
  const sideBySide = viewportW >= SIDE_BY_SIDE_MIN_VIEWPORT;
  const groupW = sideBySide ? GROUP_WIDTH : Math.min(BUBBLE_WIDTH + 40, viewportW - MARGIN * 2);
  const hang = sideBySide ? 0 : STACKED_HANG;
  const isNav = step.target !== undefined && 'nav' in step.target;

  // Capa desenfocada con "agujeros" en lo ya descubierto (el desenfoque no se puede enmascarar con SVG).
  const blurClip = `path(evenodd, 'M0 0H${viewportW}V${viewportH}H0Z${cleared.map(roundedRectPath).join('')}')`;

  const clampLeft = (left: number) =>
    Math.min(Math.max(MARGIN, left), Math.max(MARGIN, viewportW - groupW - MARGIN));
  const clampTop = (top: number) =>
    Math.min(Math.max(MARGIN + hang, top), Math.max(MARGIN + hang, viewportH - groupHeight - MARGIN));

  let groupStyle: React.CSSProperties;
  if (current && isNav && current.left + current.width + GAP + groupW + MARGIN <= viewportW) {
    groupStyle = {
      top: clampTop(current.top - 8),
      left: current.left + current.width + GAP,
      width: groupW,
    };
  } else if (current) {
    const below = current.top + current.height + GAP;
    const fitsBelow = below + groupHeight <= viewportH - MARGIN;
    groupStyle = {
      top: clampTop(fitsBelow ? below : current.top - groupHeight - GAP),
      left: clampLeft(current.left),
      width: groupW,
    };
  } else {
    groupStyle = {
      top: clampTop((viewportH - groupHeight) / 2),
      left: clampLeft((viewportW - groupW) / 2),
      width: groupW,
    };
  }

  // Si el grupo queda en la mitad derecha, Zapi pasa al lado derecho y la colita apunta hacia él.
  const groupLeft = typeof groupStyle.left === 'number' ? groupStyle.left : 0;
  const flip = sideBySide && groupLeft + groupW / 2 > viewportW / 2;

  const zapi = (
    <div
      key={`zapi-${index}`}
      aria-hidden="true"
      data-testid="tour-bubble"
      className="tour-zapi pointer-events-none flex-none"
      style={
        sideBySide
          ? { width: ZAPI, height: ZAPI, marginTop: 10 }
          : {
              width: ZAPI,
              height: ZAPI,
              marginLeft: 18,
              marginTop: -STACKED_HANG - 12,
              position: 'absolute',
            }
      }
    >
      <AssistantMascot size={ZAPI} />
    </div>
  );

  // Colita del globo de cómic: apunta hacia Zapi (a la izquierda, a la derecha o hacia arriba).
  const tailClass = sideBySide
    ? flip
      ? `border-r-[3px] border-t-[3px] ${accentBorder}`
      : `border-b-[3px] border-l-[3px] ${accentBorder}`
    : `border-l-[3px] border-t-[3px] ${accentBorder}`;
  const tailStyle: React.CSSProperties = sideBySide
    ? flip
      ? { right: -13, top: 40 }
      : { left: -13, top: 40 }
    : { top: -13, left: 60 };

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
          backdropFilter: `blur(${TOUR_BLUR_PX}px)`,
          WebkitBackdropFilter: `blur(${TOUR_BLUR_PX}px)`,
        }}
      />
      {/* La pantalla se atenúa; solo la sección que Zapi explica queda despejada. */}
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
        <rect width="100%" height="100%" fill={`rgba(0,0,0,${TOUR_DIM_OPACITY})`} mask={`url(#${maskId})`} />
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

      <div
        ref={groupRef}
        data-testid="tour-group"
        data-side={sideBySide ? (flip ? 'right' : 'left') : 'top'}
        className={`tour-card absolute flex items-start ${
          sideBySide ? `gap-2 ${flip ? 'flex-row-reverse' : 'flex-row'}` : 'flex-col'
        }`}
        style={groupStyle}
      >
        {zapi}
        {/* Globo de cómic: brota desde Zapi cada vez que cambia de paso. */}
        <div
          key={`bubble-${index}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="guided-tour-title"
          data-testid="tour-speech"
          className={`tour-speech relative min-w-0 flex-1 rounded-[26px] border-[3px] bg-white p-5 text-brand-ink shadow-[5px_5px_0_rgba(0,0,0,0.28)] ${accentBorder}`}
          style={{
            transformOrigin: sideBySide ? (flip ? '100% 52px' : '0 52px') : '70px -12px',
            width: sideBySide ? undefined : '100%',
          }}
        >
          <span
            aria-hidden="true"
            data-testid="tour-tail"
            className={`absolute h-6 w-6 rotate-45 rounded-bl-[10px] bg-white ${tailClass}`}
            style={tailStyle}
          />
          <div className="flex items-center gap-2 text-xs font-semibold text-brand-muted">
            <span className="text-brand-ink">Zapi dice</span>
            <span aria-hidden="true">·</span>
            <span>
              Paso {index + 1} de {steps.length}
            </span>
          </div>
          <h2 id="guided-tour-title" className="mt-1 font-heading text-lg font-bold">
            {step.title}
          </h2>
          <p className="mt-1 text-sm text-brand-muted">{step.description}</p>
          <ul className="mb-4 mt-2 list-disc space-y-0.5 pl-5 text-sm">
            {step.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>

          <div className="flex items-center justify-end gap-1.5">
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
