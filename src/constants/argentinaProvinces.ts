/**
 * US 4B: provincias argentinas con los nombres oficiales de la API Georef
 * (fuente de verdad del filtro `provincia` de /direcciones). Se envía el
 * `value` tal cual al backend, que lo reenvía a Georef sin normalizar.
 * La búsqueda de direcciones exige elegir provincia primero (CABA por
 * defecto) para acotar los resultados y ahorrar cuota de Georef.
 */

/** Nombre oficial en Georef para la Ciudad Autónoma de Buenos Aires. */
export const CABA_GEOREF_VALUE = 'CIUDAD AUTONOMA DE BUENOS AIRES';

export interface ArgentinaProvinceOption {
  /** Nombre oficial Georef (mayúsculas, sin acentos, con espacios). */
  readonly value: string;
  /** Etiqueta es-AR mostrada en el selector. */
  readonly label: string;
}

export const ARGENTINA_PROVINCES: readonly ArgentinaProvinceOption[] = [
  { value: CABA_GEOREF_VALUE, label: 'CABA' },
  { value: 'BUENOS AIRES', label: 'Buenos Aires (provincia)' },
  { value: 'CATAMARCA', label: 'Catamarca' },
  { value: 'CHACO', label: 'Chaco' },
  { value: 'CHUBUT', label: 'Chubut' },
  { value: 'CORDOBA', label: 'Córdoba' },
  { value: 'CORRIENTES', label: 'Corrientes' },
  { value: 'ENTRE RIOS', label: 'Entre Ríos' },
  { value: 'FORMOSA', label: 'Formosa' },
  { value: 'JUJUY', label: 'Jujuy' },
  { value: 'LA PAMPA', label: 'La Pampa' },
  { value: 'LA RIOJA', label: 'La Rioja' },
  { value: 'MENDOZA', label: 'Mendoza' },
  { value: 'MISIONES', label: 'Misiones' },
  { value: 'NEUQUEN', label: 'Neuquén' },
  { value: 'RIO NEGRO', label: 'Río Negro' },
  { value: 'SALTA', label: 'Salta' },
  { value: 'SAN JUAN', label: 'San Juan' },
  { value: 'SAN LUIS', label: 'San Luis' },
  { value: 'SANTA CRUZ', label: 'Santa Cruz' },
  { value: 'SANTA FE', label: 'Santa Fe' },
  { value: 'SANTIAGO DEL ESTERO', label: 'Santiago del Estero' },
  { value: 'TIERRA DEL FUEGO', label: 'Tierra del Fuego' },
  { value: 'TUCUMAN', label: 'Tucumán' },
];
