import type { ScheduleDay } from '../../types/schedule';
import type { ServiceRequestPhoto, ServiceRequestTimeSlot } from '../../types/solicitud';

export interface SolicitudFormValues {
  readonly title: string;
  readonly description: string;
  readonly tradeCode: string | null;
  readonly serviceLocation: string;
  readonly availability: string;
  readonly photos: readonly File[];
  /** US 17: true si el usuario reemplazó el conjunto adjunto de fotos. */
  readonly photosChanged: boolean;
  /** US 19B: coordenadas capturadas automáticamente para la solicitud. */
  readonly serviceLatitude: number | null;
  readonly serviceLongitude: number | null;
  /** US 4B: nomenclatura normalizada de Georef; null en ingreso manual o legado. */
  readonly serviceAddressNormalized: string | null;
  /** Zona pública (localidad y provincia) visible para profesionales. */
  readonly servicePublicLocation: string | null;
  /** US 4B: aclaraciones de ubicación ("Timbre 3B"). */
  readonly serviceLocationNotes: string | null;
  /** US 4B: origen de las coordenadas enviadas. */
  readonly locationSource: 'BROWSER' | 'GEOCODED' | null;
  /** US 4B (V116): días de la semana preferidos (1 a 7, lunes a domingo). */
  readonly preferredDaysOfWeek: readonly ScheduleDay[];
  /** US 4B (V116): horas fraccionadas dentro de la franja; vacío = franja completa. */
  readonly preferredHours: readonly number[];
  /** US 4B: franja horaria elegida; null en edición legada. */
  readonly preferredTimeSlots: readonly ServiceRequestTimeSlot[];
}

export interface SolicitudFormProps {
  readonly isSubmitting: boolean;
  readonly submitLabel: string;
  readonly submittingLabel: string;
  /** Si se informa, muestra un botón «Cancelar» a la izquierda del botón de envío. */
  readonly onCancel?: () => void;
  /** Mensaje del backend cuando la publicación/edición fue rechazada. */
  readonly apiError?: string | null;
  /** Valores iniciales para la edición (US 17); en creación van vacíos. */
  readonly initialValues?: {
    readonly title?: string;
    readonly description?: string;
    readonly tradeCode?: string | null;
    readonly serviceLocation?: string;
    readonly availability?: string;
    /** US 4B: datos estructurados para precargar la edición. */
    readonly serviceLatitude?: number | null;
    readonly serviceLongitude?: number | null;
    readonly serviceAddressNormalized?: string | null;
    readonly servicePublicLocation?: string | null;
    readonly serviceLocationNotes?: string | null;
    readonly locationSource?: 'BROWSER' | 'GEOCODED' | null;
    readonly preferredDaysOfWeek?: readonly (ScheduleDay | string)[] | null;
    readonly preferredHours?: readonly number[] | null;
    readonly preferredTimeSlots?: readonly ServiceRequestTimeSlot[] | null;
  };
  readonly existingPhotos?: readonly ServiceRequestPhoto[];
  readonly trades: readonly { code: string; name: string }[];
  readonly tradesStatus: 'loading' | 'success' | 'empty' | 'error';
  readonly tradesError?: string | null;
  readonly onReloadTrades?: () => void;
  /**
   * US 19B: cuando es true (creación de solicitud), se intenta capturar la
   * geolocalización del navegador. La ubicación publicada sigue saliendo del
   * buscador de direcciones elegido por el usuario.
   */
  readonly requireLocation?: boolean;
  /**
   * US 4B: en creación los campos de dirección y disponibilidad usan la
   * interfaz estructurada (autocompletado + fecha/franja); en edición se
   * mantienen los textos clásicos.
   */
  readonly mode?: 'create' | 'edit';
  /**
   * US 37: variante urgente. Oculta días, franjas y horas, muestra la
   * disponibilidad fija "Lo antes posible" y el aviso de costos.
   */
  readonly urgent?: boolean;
  readonly onSubmit: (values: SolicitudFormValues) => Promise<void>;
}

export interface FieldErrors {
  title?: string;
  description?: string;
  serviceLocation?: string;
  locationNotes?: string;
  photos?: string;
  location?: string;
  preferredDays?: string;
  preferredTimeSlots?: string;
}
