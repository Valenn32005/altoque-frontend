import { describe, expect, it } from 'vitest';
import { buildGoogleMapsUrl, buildServiceLocationMessage } from './serviceLocationMessage';

describe('serviceLocationMessage', () => {
  it('usa las coordenadas para el enlace de Google Maps cuando existen', () => {
    expect(
      buildGoogleMapsUrl({ serviceAddressNormalized: 'Calle 1', serviceLatitude: -34.6, serviceLongitude: -58.4 }),
    ).toBe('https://www.google.com/maps/search/?api=1&query=-34.6,-58.4');
  });

  it('sin coordenadas busca por la dirección codificada', () => {
    expect(buildGoogleMapsUrl({ serviceAddressNormalized: 'Av. Siempre Viva 742, CABA' })).toBe(
      'https://www.google.com/maps/search/?api=1&query=Av.%20Siempre%20Viva%20742%2C%20CABA',
    );
  });

  it('arma el mensaje con dirección, aclaraciones y enlace', () => {
    const text = buildServiceLocationMessage({
      serviceAddressNormalized: 'Calle 1 123',
      serviceLocationNotes: 'Timbre 3B',
      serviceLatitude: 1,
      serviceLongitude: 2,
    });
    expect(text).toContain('Calle 1 123');
    expect(text).toContain('Aclaraciones: Timbre 3B');
    expect(text).toContain('https://www.google.com/maps/search/?api=1&query=1,2');
  });

  it('usa serviceLocation como respaldo y devuelve null sin datos de ubicación', () => {
    expect(buildServiceLocationMessage({ serviceLocation: 'Rosario, Santa Fe' })).toContain('Rosario, Santa Fe');
    expect(buildServiceLocationMessage({ serviceAddressNormalized: '  ' })).toBeNull();
  });
});
