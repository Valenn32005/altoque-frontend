import { beforeEach, describe, expect, it } from 'vitest';
import { clientProfileMockService } from './clientProfile.mock';

describe('clientProfileMockService', () => {
  beforeEach(() => {
    clientProfileMockService.reset();
  });

  describe('getMyProfile', () => {
    it('obtiene el perfil propio inicial con teléfono incluido', async () => {
      const profile = await clientProfileMockService.getMyProfile();

      expect(profile).toMatchObject({
        clientId: 101,
        fullName: 'Juan Pérez (Cliente)',
        phone: '+541198765432',
        avatarUrl: null,
        approximateZone: 'Palermo, CABA',
        memberSince: '2026-01-15T10:00:00Z',
        averageRating: 4.8,
        totalReviewsCount: 3,
        totalRequestsCount: 5,
        completedHiringsCount: 4,
      });
      expect(profile.reviews).toHaveLength(1);
    });

    it('devuelve una copia aislada que no afecta el estado interno si se muta', async () => {
      const profile1 = await clientProfileMockService.getMyProfile();
      profile1.fullName = 'Nombre Mutado';

      const profile2 = await clientProfileMockService.getMyProfile();
      expect(profile2.fullName).toBe('Juan Pérez (Cliente)');
    });
  });

  describe('updateMyProfile', () => {
    it('actualiza campos de texto provistos', async () => {
      const updated = await clientProfileMockService.updateMyProfile({
        full_name: 'Juan Carlos Pérez',
        phone: '+541100001111',
        profile_photo_url: 'https://cdn.altoque.com/avatars/juan.jpg',
        location_zone: 'Belgrano, CABA',
      });

      expect(updated.fullName).toBe('Juan Carlos Pérez');
      expect(updated.phone).toBe('+541100001111');
      expect(updated.avatarUrl).toBe('https://cdn.altoque.com/avatars/juan.jpg');
      expect(updated.approximateZone).toBe('Belgrano, CABA');
    });

    it('conserva valores existentes cuando los campos son null o se omiten', async () => {
      await clientProfileMockService.updateMyProfile({
        phone: '+541100001111',
      });

      const updated = await clientProfileMockService.updateMyProfile({
        full_name: null,
        profile_photo_url: null,
        location_zone: null,
      });

      expect(updated.fullName).toBe('Juan Pérez (Cliente)');
      expect(updated.phone).toBe('+541100001111');
      expect(updated.approximateZone).toBe('Palermo, CABA');
    });

    it('limpia campos opcionales a null cuando se envía cadena vacía', async () => {
      // Primero asignamos valores
      await clientProfileMockService.updateMyProfile({
        phone: '+541100001111',
        profile_photo_url: 'https://cdn.altoque.com/avatars/juan.jpg',
        location_zone: 'Belgrano, CABA',
      });

      // Luego enviamos cadenas vacías
      const updated = await clientProfileMockService.updateMyProfile({
        phone: '',
        profile_photo_url: '',
        location_zone: '',
      });

      expect(updated.phone).toBeNull();
      expect(updated.avatarUrl).toBeNull();
      expect(updated.approximateZone).toBeNull();
    });

    it('rechaza con 400 si full_name está vacío o contiene solo espacios', async () => {
      await expect(
        clientProfileMockService.updateMyProfile({ full_name: '' }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'El nombre completo no puede estar vacío ni contener solo espacios.',
      });

      await expect(
        clientProfileMockService.updateMyProfile({ full_name: '   ' }),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });
  });

  describe('uploadMyProfilePhoto', () => {
    it('asocia la URL del archivo almacenado al perfil', async () => {
      const file = new File([new Uint8Array(16)], 'avatar.jpg', { type: 'image/jpeg' });

      const updated = await clientProfileMockService.uploadMyProfilePhoto(file);

      expect(updated.avatarUrl).toMatch(/^\/media\/mock-avatar-\d+\.jpg$/);

      const profile = await clientProfileMockService.getMyProfile();
      expect(profile.avatarUrl).toBe(updated.avatarUrl);
    });

    it('rechaza con 415 un archivo que no es una imagen JPG, JPEG, PNG o WEBP', async () => {
      const file = new File([new Uint8Array(16)], 'documento.pdf', {
        type: 'application/pdf',
      });

      await expect(clientProfileMockService.uploadMyProfilePhoto(file)).rejects.toMatchObject({
        statusCode: 415,
      });
    });

    it('rechaza con 413 un archivo que supera los 5 MB', async () => {
      const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.png', {
        type: 'image/png',
      });

      await expect(clientProfileMockService.uploadMyProfilePhoto(file)).rejects.toMatchObject({
        statusCode: 413,
      });
    });
  });

  describe('getClientProfile', () => {
    it('obtiene el perfil público del cliente sin el teléfono', async () => {
      const publicProfile = await clientProfileMockService.getClientProfile('101');

      expect(publicProfile.clientId).toBe(101);
      expect(publicProfile.fullName).toBe('Juan Pérez (Cliente)');
      expect(publicProfile.phone).toBeUndefined();
      expect(publicProfile.approximateZone).toBe('Palermo, CABA');
    });

    it('rechaza con 400 si el clientId no es válido', async () => {
      await expect(clientProfileMockService.getClientProfile('abc')).rejects.toMatchObject({
        statusCode: 400,
        message: 'El identificador del cliente no tiene un formato válido',
      });

      await expect(clientProfileMockService.getClientProfile('-5')).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('rechaza con 404 si el cliente no existe', async () => {
      await expect(clientProfileMockService.getClientProfile('999')).rejects.toMatchObject({
        statusCode: 404,
        message: 'Perfil no encontrado.',
      });
    });
  });

  describe('isValidClientId', () => {
    it('valida identificadores numéricos positivos', () => {
      expect(clientProfileMockService.isValidClientId('101')).toBe(true);
      expect(clientProfileMockService.isValidClientId('  101  ')).toBe(true);
      expect(clientProfileMockService.isValidClientId('0')).toBe(false);
      expect(clientProfileMockService.isValidClientId('-101')).toBe(false);
      expect(clientProfileMockService.isValidClientId('abc')).toBe(false);
      expect(clientProfileMockService.isValidClientId('')).toBe(false);
    });
  });

  describe('reset', () => {
    it('restaura el perfil inicial después de mutaciones', async () => {
      await clientProfileMockService.updateMyProfile({
        full_name: 'Nombre Cambiado',
        phone: '+541188887777',
      });

      clientProfileMockService.reset();

      const profile = await clientProfileMockService.getMyProfile();
      expect(profile.fullName).toBe('Juan Pérez (Cliente)');
      expect(profile.phone).toBe('+541198765432');
    });
  });
});
