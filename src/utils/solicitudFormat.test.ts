import { describe, expect, it } from 'vitest';
import {
  formatEstimatedTime,
  formatDistanceBadge,
  formatDistanceKm,
  formatSolicitudDate,
  getSolicitudAvailability,
  getSolicitudDescription,
  getSolicitudLocation,
  getSolicitudTitle,
  getSolicitudTradeName,
  parseSolicitudRouteId,
} from './solicitudFormat';

describe('formatDistanceKm', () => {
  it('formatea siempre un decimal con coma', () => {
    expect(formatDistanceKm(2.4)).toBe('2,4 km');
    expect(formatDistanceKm(3)).toBe('3,0 km');
    expect(formatDistanceKm(0)).toBe('0,0 km');
    expect(formatDistanceKm(7.256)).toBe('7,3 km');
  });

  it('devuelve el fallback para valores no finitos, negativos o nulos', () => {
    expect(formatDistanceKm(Number.NaN)).toBe('Distancia no disponible');
    expect(formatDistanceKm(Number.POSITIVE_INFINITY)).toBe(
      'Distancia no disponible',
    );
    expect(formatDistanceKm(Number.NEGATIVE_INFINITY)).toBe(
      'Distancia no disponible',
    );
    expect(formatDistanceKm(-1)).toBe('Distancia no disponible');
    expect(formatDistanceKm(null)).toBe('Distancia no disponible');
    expect(formatDistanceKm(undefined)).toBe('Distancia no disponible');
  });
});

describe('formatDistanceBadge', () => {
  it('antepone "A" a la distancia formateada', () => {
    expect(formatDistanceBadge(2.4)).toBe('A 2,4 km');
    expect(formatDistanceBadge(0)).toBe('A 0,0 km');
  });

  it('mantiene el fallback cuando no hay distancia', () => {
    expect(formatDistanceBadge(null)).toBe('Distancia no disponible');
    expect(formatDistanceBadge(undefined)).toBe('Distancia no disponible');
  });
});

describe('formatSolicitudDate', () => {
  it('formatea una fecha ISO como fecha absoluta local es-AR', () => {
    expect(formatSolicitudDate('2026-10-24T12:00:00Z')).toBe('24/10/2026');
    expect(formatSolicitudDate('2026-01-15T12:00:00Z')).toBe('15/01/2026');
    expect(formatSolicitudDate('2026-07-03T12:00:00Z')).toBe('03/07/2026');
  });

  it('devuelve el fallback para fechas vacías o inválidas', () => {
    expect(formatSolicitudDate('')).toBe('Fecha no disponible');
    expect(formatSolicitudDate('   ')).toBe('Fecha no disponible');
    expect(formatSolicitudDate('no-es-fecha')).toBe('Fecha no disponible');
    expect(formatSolicitudDate(null as unknown as string)).toBe(
      'Fecha no disponible',
    );
    expect(formatSolicitudDate(undefined as unknown as string)).toBe(
      'Fecha no disponible',
    );
  });
});

describe('parseSolicitudRouteId', () => {
  it('acepta ids positivos y normaliza ceros a la izquierda', () => {
    expect(parseSolicitudRouteId('1')).toBe(1);
    expect(parseSolicitudRouteId('42')).toBe(42);
    expect(parseSolicitudRouteId('007')).toBe(7);
  });

  it('rechaza ids no numéricos, no enteros, no positivos o no seguros', () => {
    expect(parseSolicitudRouteId(undefined)).toBeNull();
    expect(parseSolicitudRouteId('')).toBeNull();
    expect(parseSolicitudRouteId('abc')).toBeNull();
    expect(parseSolicitudRouteId('1.5')).toBeNull();
    expect(parseSolicitudRouteId('-2')).toBeNull();
    expect(parseSolicitudRouteId('0')).toBeNull();
    expect(parseSolicitudRouteId('1e3')).toBeNull();
    expect(parseSolicitudRouteId(' 1')).toBeNull();
    expect(parseSolicitudRouteId('9007199254740993')).toBeNull();
  });
});

describe('fallbacks de texto', () => {
  it('usa “Sin título” cuando el título está vacío o solo tiene espacios', () => {
    expect(getSolicitudTitle('')).toBe('Sin título');
    expect(getSolicitudTitle('   ')).toBe('Sin título');
    expect(getSolicitudTitle('Pérdida de agua')).toBe('Pérdida de agua');
  });

  it('usa “Sin descripción” cuando la descripción está vacía', () => {
    expect(getSolicitudDescription('')).toBe('Sin descripción');
    expect(getSolicitudDescription('   ')).toBe('Sin descripción');
    expect(getSolicitudDescription('Descripción completa')).toBe(
      'Descripción completa',
    );
  });

  it('usa “Oficio no especificado” cuando el oficio falta', () => {
    expect(getSolicitudTradeName(null)).toBe('Oficio no especificado');
    expect(getSolicitudTradeName('')).toBe('Oficio no especificado');
    expect(getSolicitudTradeName('   ')).toBe('Oficio no especificado');
    expect(getSolicitudTradeName('Plomería')).toBe('Plomería');
  });

  it('usa “Zona no especificada” cuando la zona está vacía', () => {
    expect(getSolicitudLocation('')).toBe('Zona no especificada');
    expect(getSolicitudLocation('   ')).toBe('Zona no especificada');
    expect(getSolicitudLocation('Caballito')).toBe('Caballito');
  });

  it('elimina segmentos repetidos de la zona (localidad y provincia iguales)', () => {
    expect(
      getSolicitudLocation(
        'Ciudad Autónoma de Buenos Aires, Ciudad Autónoma de Buenos Aires',
      ),
    ).toBe('Ciudad Autónoma de Buenos Aires');
    expect(
      getSolicitudLocation('  caba  , CABA ,Buenos Aires '),
    ).toBe('caba, Buenos Aires');
    expect(
      getSolicitudLocation('La Plata, Buenos Aires, La Plata'),
    ).toBe('La Plata, Buenos Aires');
    expect(getSolicitudLocation('La Plata, Buenos Aires')).toBe(
      'La Plata, Buenos Aires',
    );
  });

  it('usa “Disponibilidad no especificada” cuando la disponibilidad está vacía', () => {
    expect(getSolicitudAvailability('')).toBe(
      'Disponibilidad no especificada',
    );
    expect(getSolicitudAvailability('   ')).toBe(
      'Disponibilidad no especificada',
    );
    expect(getSolicitudAvailability('Lunes a viernes, tarde')).toBe(
      'Lunes a viernes, tarde',
    );
  });
});

describe('formatEstimatedTime', () => {
  it.each([
    [120, '2 hs'],
    [60, '1 h'],
    [90, '1 h 30 min'],
    [45, '45 min'],
    [1440, '1 día'],
    [2880, '2 días'],
    [2160, '36 hs'],
    [0, 'A convenir'],
  ])('%i min -> %s', (minutes, expected) => {
    expect(formatEstimatedTime(minutes)).toBe(expected);
  });
});
