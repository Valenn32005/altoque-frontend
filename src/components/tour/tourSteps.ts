import type { TourRole } from '../../utils/guidedTour';

/** Qué se resalta: un botón del menú lateral (por su rótulo) o una sección del dashboard. */
export type TourTarget =
  | { readonly nav: string }
  | { readonly section: string };

export interface TourStep {
  /** Sin objetivo es el paso de bienvenida (tarjeta centrada). */
  readonly target?: TourTarget;
  readonly title: string;
  readonly description: string;
  readonly bullets: readonly string[];
}

const WELCOME: TourStep = {
  title: 'Bienvenido a AlToque',
  description:
    'Te mostramos en un minuto qué hace cada botón del menú y cada sección del dashboard. Podés saltarlo cuando quieras.',
  bullets: ['Se muestra una sola vez', 'Lo podés repetir desde tu menú de usuario'],
};

const CLIENT_STEPS: readonly TourStep[] = [
  WELCOME,
  {
    target: { nav: 'Dashboard' },
    title: 'Tu punto de partida',
    description: 'Un resumen de todo lo que pasa en tu cuenta.',
    bullets: ['Mirá tus solicitudes y trabajos de un vistazo', 'Entrá rápido a lo que tengas pendiente'],
  },
  {
    target: { nav: 'Notificaciones' },
    title: 'Todo lo que pasa, al toque',
    description: 'Acá te avisamos de cotizaciones, mensajes y pagos.',
    bullets: ['Filtrá por tipo y marcá como leídas', 'Los avisos de AlToque se ven destacados'],
  },
  {
    target: { nav: 'Buscar profesionales' },
    title: 'Encontrá a quién te lo resuelve',
    description: 'Explorá perfiles de tu zona por oficio.',
    bullets: ['Filtrá por distancia, costo y verificación', 'Mirá credenciales, fotos y reseñas'],
  },
  {
    target: { nav: 'Nueva solicitud' },
    title: 'Contá qué necesitás',
    description: 'Publicá el arreglo y recibí cotizaciones.',
    bullets: ['Elegí el oficio y sumá fotos', 'Indicá días y horarios que te vienen bien'],
  },
  {
    target: { nav: 'Solicitud urgente' },
    title: 'Cuando no puede esperar',
    description: 'Pedí ayuda a profesionales que aceptan urgencias.',
    bullets: ['Se avisa a los que tenés cerca', 'Disponibilidad inmediata'],
  },
  {
    target: { nav: 'Ver solicitudes' },
    title: 'Tus pedidos abiertos',
    description: 'Seguí las solicitudes abiertas y en cotización.',
    bullets: ['Compará las cotizaciones que llegan', 'Editá o cancelá mientras estén abiertas'],
  },
  {
    target: { nav: 'Chats' },
    title: 'Hablá con el profesional',
    description: 'Coordiná los detalles por el chat interno.',
    bullets: ['Mandá fotos y mensajes', 'Todo queda guardado en la plataforma'],
  },
  {
    target: { nav: 'Trabajos activos' },
    title: 'Lo que está en marcha',
    description: 'Los trabajos que ya contrataste.',
    bullets: ['Confirmá cuando quedó todo bien', 'Iniciá un reclamo si algo salió mal'],
  },
  {
    target: { nav: 'Historial de trabajos' },
    title: 'Lo que ya terminó',
    description: 'Tus trabajos finalizados, siempre a mano.',
    bullets: ['Filtrá por período', 'Repasá reseñas y detalles'],
  },
  {
    target: { nav: 'Mis pagos' },
    title: 'Tu plata, a la vista',
    description: 'Tus pagos retenidos y liberados.',
    bullets: ['Descargá los comprobantes', 'El pago se libera cuando confirmás'],
  },
  {
    target: { nav: 'Favoritos' },
    title: 'Tus profesionales de confianza',
    description: 'Guardá perfiles para volver a contratarlos.',
    bullets: ['Encontralos rápido la próxima vez', 'Mandales solicitudes directas'],
  },
  {
    target: { section: 'dash-overview' },
    title: 'Tu resumen',
    description: 'Tus solicitudes y trabajos en marcha, de un vistazo.',
    bullets: ['Lo que está abierto y lo que está en curso', 'Entrá directo al detalle'],
  },
  {
    target: { section: 'dash-favorites' },
    title: 'Tus favoritos',
    description: 'Los profesionales que guardaste, a un toque.',
    bullets: ['Volvé a contratarlos rápido', 'Mirá su perfil y reseñas'],
  },
];

const PROFESSIONAL_STEPS: readonly TourStep[] = [
  WELCOME,
  {
    target: { nav: 'Dashboard' },
    title: 'Tu punto de partida',
    description: 'Un resumen de tu actividad.',
    bullets: ['Trabajos activos y pendientes', 'Atajos a lo importante'],
  },
  {
    target: { nav: 'Notificaciones' },
    title: 'Todo lo que pasa, al toque',
    description: 'Avisos de solicitudes, cotizaciones, pagos y de AlToque.',
    bullets: ['Los cambios de comisión y precios se ven destacados', 'Marcá como leídas o eliminá'],
  },
  {
    target: { nav: 'Solicitudes' },
    title: 'Pedidos cerca tuyo',
    description: 'Encontrá trabajos de tu oficio y zona.',
    bullets: ['Filtrá por distancia y urgencia', 'Mandá tu cotización desde el detalle'],
  },
  {
    target: { nav: 'Mis cotizaciones' },
    title: 'Seguí tus propuestas',
    description: 'El estado de cada cotización que enviaste.',
    bullets: ['Pendientes, aceptadas y rechazadas', 'Reenviá si el cliente pide ajustes'],
  },
  {
    target: { nav: 'Chats' },
    title: 'Hablá con tus clientes',
    description: 'Coordiná los detalles del trabajo.',
    bullets: ['Mensajes y fotos', 'Avisos de mensajes nuevos'],
  },
  {
    target: { nav: 'Trabajos activos' },
    title: 'Lo que tenés en marcha',
    description: 'Los trabajos que te contrataron.',
    bullets: ['Marcá el trabajo como finalizado', 'Seguí el código de confirmación'],
  },
  {
    target: { nav: 'Historial de trabajos' },
    title: 'Lo que ya terminaste',
    description: 'Tus trabajos completados.',
    bullets: ['En curso y completados', 'Mirá tus reseñas'],
  },
  {
    target: { nav: 'Mis liquidaciones' },
    title: 'Tus cobros',
    description: 'Cuánto cobraste y cuándo.',
    bullets: ['Vinculá tu cuenta bancaria', 'Detalle de comisión por trabajo'],
  },
  {
    target: { nav: 'Planes Premium' },
    title: 'Destacate más',
    description: 'Planes con más alcance y beneficios.',
    bullets: ['Más oficios y alertas anticipadas', 'Con Max se suma el panel de métricas'],
  },
  {
    target: { nav: 'Métricas' },
    title: 'Tus números',
    description: 'El panel de métricas de tu plan Max.',
    bullets: ['Demanda y rendimiento de tus trabajos', 'Disponible con el plan Max'],
  },
  {
    target: { section: 'dash-quick' },
    title: 'Accesos rápidos',
    description: 'Lo que más usás, a un toque.',
    bullets: ['Ir a solicitudes y cotizaciones', 'Sin pasar por el menú'],
  },
  {
    target: { section: 'dash-overview' },
    title: 'Tu resumen',
    description: 'Tu actividad y tus trabajos en marcha.',
    bullets: ['Lo que tenés pendiente hoy', 'Entrá directo al detalle'],
  },
  {
    target: { section: 'dash-offers' },
    title: 'Ofertas directas',
    description: 'Clientes que te mandaron un trabajo a vos.',
    bullets: ['Aceptá o rechazá desde acá', 'Respondé rápido para no perder el trabajo'],
  },
  {
    target: { section: 'dash-urgent' },
    title: 'Solicitudes urgentes',
    description: 'Pedidos urgentes de tu zona.',
    bullets: ['Se muestran los que coinciden con tu oficio', 'Ideal si aceptás urgencias'],
  },
];

export function tourStepsFor(role: TourRole): readonly TourStep[] {
  return role === 'PROFESSIONAL' ? PROFESSIONAL_STEPS : CLIENT_STEPS;
}
