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
  title: '¡Hola! Soy Zapi',
  description:
    'Te explico en un minuto para qué sirve cada zona del menú y del dashboard. Podés saltarlo cuando quieras.',
  bullets: ['Se muestra una sola vez', 'Lo podés repetir desde tu menú de usuario'],
};

const CLIENT_STEPS: readonly TourStep[] = [
  WELCOME,
  {
    target: { nav: 'Dashboard' },
    title: 'Acá arrancamos',
    description: 'Este es tu punto de partida: te cuento todo lo que pasa en tu cuenta.',
    bullets: ['Mirá tus solicitudes y trabajos de un vistazo', 'Entrá rápido a lo que tengas pendiente'],
  },
  {
    target: { nav: 'Notificaciones' },
    title: 'Yo te aviso, al toque',
    description: 'Cuando llegue una cotización, un mensaje o un pago, te cuento acá.',
    bullets: ['Filtrá por tipo y marcá como leídas', 'Los avisos de AlToque se ven destacados'],
  },
  {
    target: { nav: 'Buscar profesionales' },
    title: 'Buscá a quién te lo resuelve',
    description: 'Mirá perfiles de tu zona, por oficio. ¡Hay de todo!',
    bullets: ['Filtrá por distancia, costo y verificación', 'Mirá credenciales, fotos y reseñas'],
  },
  {
    target: { nav: 'Nueva solicitud' },
    title: 'Contame qué necesitás',
    description: 'Publicá el arreglo y yo te ayudo a juntar cotizaciones.',
    bullets: ['Elegí el oficio y sumá fotos', 'Indicá días y horarios que te vienen bien'],
  },
  {
    target: { nav: 'Solicitud urgente' },
    title: '¡Cuando no puede esperar!',
    description: 'Salgo corriendo a avisarle a los que aceptan urgencias.',
    bullets: ['Se avisa a los que tenés cerca', 'Disponibilidad inmediata'],
  },
  {
    target: { nav: 'Ver solicitudes' },
    title: 'Tus pedidos abiertos',
    description: 'Acá seguís cada solicitud y comparás lo que te llega.',
    bullets: ['Compará las cotizaciones que llegan', 'Editá o cancelá mientras estén abiertas'],
  },
  {
    target: { nav: 'Chats' },
    title: 'Charlá con el profesional',
    description: 'Arreglá los detalles acá; yo guardo todo por si lo necesitás.',
    bullets: ['Mandá fotos y mensajes', 'Todo queda guardado en la plataforma'],
  },
  {
    target: { nav: 'Trabajos activos' },
    title: 'Lo que está en marcha',
    description: 'Tus trabajos ya contratados, siempre a la vista.',
    bullets: ['Confirmá cuando quedó todo bien', 'Iniciá un reclamo si algo salió mal'],
  },
  {
    target: { nav: 'Historial de trabajos' },
    title: 'Lo que ya terminó',
    description: 'Tus trabajos finalizados, para repasar cuando quieras.',
    bullets: ['Filtrá por período', 'Repasá reseñas y detalles'],
  },
  {
    target: { nav: 'Mis pagos' },
    title: 'Tu plata, bien cuidada',
    description: 'Te muestro qué está retenido y qué ya se liberó.',
    bullets: ['Descargá los comprobantes', 'El pago se libera cuando confirmás'],
  },
  {
    target: { nav: 'Favoritos' },
    title: 'Tus favoritos del alma',
    description: 'Guardá a los que te encantaron para volver a llamarlos.',
    bullets: ['Encontralos rápido la próxima vez', 'Mandales solicitudes directas'],
  },
  {
    target: { section: 'dash-overview' },
    title: 'Tu resumen',
    description: 'Mirá de un vistazo qué está abierto y qué está en curso.',
    bullets: ['Lo que está abierto y lo que está en curso', 'Entrá directo al detalle'],
  },
  {
    target: { section: 'dash-favorites' },
    title: 'Tus favoritos',
    description: 'Acá viven los profesionales que guardaste, a un toque.',
    bullets: ['Volvé a contratarlos rápido', 'Mirá su perfil y reseñas'],
  },
];

const PROFESSIONAL_STEPS: readonly TourStep[] = [
  WELCOME,
  {
    target: { nav: 'Dashboard' },
    title: 'Acá arrancamos',
    description: 'Este es tu punto de partida: un resumen de tu actividad.',
    bullets: ['Trabajos activos y pendientes', 'Atajos a lo importante'],
  },
  {
    target: { nav: 'Notificaciones' },
    title: 'Yo te aviso, al toque',
    description: 'Acá te cuento de solicitudes, cotizaciones, pagos y novedades de AlToque.',
    bullets: ['Los cambios de comisión y precios se ven destacados', 'Marcá como leídas o eliminá'],
  },
  {
    target: { nav: 'Solicitudes' },
    title: 'Pedidos cerca tuyo',
    description: 'Te traigo los trabajos de tu oficio y tu zona.',
    bullets: ['Filtrá por distancia y urgencia', 'Mandá tu cotización desde el detalle'],
  },
  {
    target: { nav: 'Mis cotizaciones' },
    title: 'Seguí tus propuestas',
    description: 'Fijate cómo viene cada cotización que mandaste.',
    bullets: ['Pendientes, aceptadas y rechazadas', 'Reenviá si el cliente pide ajustes'],
  },
  {
    target: { nav: 'Chats' },
    title: 'Charlá con tus clientes',
    description: 'Coordiná los detalles del trabajo; yo te aviso si escriben.',
    bullets: ['Mensajes y fotos', 'Avisos de mensajes nuevos'],
  },
  {
    target: { nav: 'Trabajos activos' },
    title: 'Lo que tenés en marcha',
    description: 'Los trabajos que te contrataron, ¡a darle!',
    bullets: ['Marcá el trabajo como finalizado', 'Seguí el código de confirmación'],
  },
  {
    target: { nav: 'Historial de trabajos' },
    title: 'Lo que ya terminaste',
    description: 'Tus trabajos completados. ¡Buen laburo!',
    bullets: ['En curso y completados', 'Mirá tus reseñas'],
  },
  {
    target: { nav: 'Mis liquidaciones' },
    title: 'Tus cobros',
    description: 'Te cuento cuánto cobraste y cuándo.',
    bullets: ['Vinculá tu cuenta bancaria', 'Detalle de comisión por trabajo'],
  },
  {
    target: { nav: 'Planes Premium' },
    title: 'Destacate más',
    description: 'Planes con más alcance y beneficios para vos.',
    bullets: ['Más oficios y alertas anticipadas', 'Con Max se suma el panel de métricas'],
  },
  {
    target: { nav: 'Métricas' },
    title: 'Tus números',
    description: 'Tu panel de métricas del plan Max.',
    bullets: ['Demanda y rendimiento de tus trabajos', 'Disponible con el plan Max'],
  },
  {
    target: { section: 'dash-quick' },
    title: 'Accesos rápidos',
    description: 'Lo que más usás, a un toque. Sin vueltas.',
    bullets: ['Ir a solicitudes y cotizaciones', 'Sin pasar por el menú'],
  },
  {
    target: { section: 'dash-overview' },
    title: 'Tu resumen',
    description: 'Tu actividad y tus trabajos en marcha, todo junto.',
    bullets: ['Lo que tenés pendiente hoy', 'Entrá directo al detalle'],
  },
  {
    target: { section: 'dash-offers' },
    title: 'Ofertas directas',
    description: '¡Clientes que te eligieron a vos para un trabajo!',
    bullets: ['Aceptá o rechazá desde acá', 'Respondé rápido para no perder el trabajo'],
  },
  {
    target: { section: 'dash-urgent' },
    title: 'Solicitudes urgentes',
    description: 'Pedidos urgentes de tu zona, calentitos.',
    bullets: ['Se muestran los que coinciden con tu oficio', 'Ideal si aceptás urgencias'],
  },
];

export function tourStepsFor(role: TourRole): readonly TourStep[] {
  return role === 'PROFESSIONAL' ? PROFESSIONAL_STEPS : CLIENT_STEPS;
}
