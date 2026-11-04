import { beforeEach, describe, expect, it } from 'vitest';
import { professionalMockService } from './professionalService.mock';
import { MAX_FILE_SIZE_BYTES } from '../utils/profileValidation';

describe('professionalMockService', () => {
  beforeEach(() => {
    professionalMockService.reset();
  });

  describe('getMyProfile', () => {
    it('obtiene el perfil propio inicial con disponibilidad, teléfono y especialidades', async () => {
      const profile = await professionalMockService.getMyProfile();

      expect(profile).toMatchObject({
        id: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        fullName: 'Mariano Rodríguez',
        profileImageUrl: 'https://cdn.altoque.com/avatars/mariano.jpg',
        phone: '+541155554444',
        active: true,
      });
      expect(profile.specialties.length).toBeGreaterThanOrEqual(2);
      expect(profile.credentials.length).toBeGreaterThanOrEqual(1);
      expect(profile.trades.length).toBeGreaterThanOrEqual(1);
    });

    it('devuelve una copia aislada que no muta el estado interno', async () => {
      const profile1 = await professionalMockService.getMyProfile();
      Object.assign(profile1, { fullName: 'Nombre Mutado' });

      const profile2 = await professionalMockService.getMyProfile();
      expect(profile2.fullName).toBe('Mariano Rodríguez');
    });
  });

  describe('updateMyProfile', () => {
    it('conmuta la disponibilidad operativa (active)', async () => {
      const updated = await professionalMockService.updateMyProfile({ active: false });
      expect(updated.active).toBe(false);

      const toggledAgain = await professionalMockService.updateMyProfile({ active: true });
      expect(toggledAgain.active).toBe(true);
    });

    it('conmuta la preferencia de trabajos urgentes (accepts_urgent) sin tocar active', async () => {
      const updated = await professionalMockService.updateMyProfile({ accepts_urgent: true });
      expect(updated.acceptsUrgent).toBe(true);
      expect(updated.active).toBe(true);

      const toggledAgain = await professionalMockService.updateMyProfile({
        accepts_urgent: false,
      });
      expect(toggledAgain.acceptsUrgent).toBe(false);
      expect(toggledAgain.active).toBe(true);
    });

    it('actualiza campos de texto e imagen', async () => {
      const updated = await professionalMockService.updateMyProfile({
        full_name: 'Mariano Alejandro Rodríguez',
        phone: '+541199998888',
        profile_image_url: 'https://cdn.altoque.com/avatars/nuevo.jpg',
      });

      expect(updated.fullName).toBe('Mariano Alejandro Rodríguez');
      expect(updated.phone).toBe('+541199998888');
      expect(updated.profileImageUrl).toBe('https://cdn.altoque.com/avatars/nuevo.jpg');
    });

    it('limpia phone y profile_image_url al enviar cadena vacía', async () => {
      const updated = await professionalMockService.updateMyProfile({
        phone: '',
        profile_image_url: '',
      });

      expect(updated.phone).toBeNull();
      expect(updated.profileImageUrl).toBeNull();
    });

    it('rechaza con 400 si full_name está vacío o contiene solo espacios', async () => {
      await expect(
        professionalMockService.updateMyProfile({ full_name: '' }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'El nombre completo no puede estar vacío ni contener solo espacios.',
      });

      await expect(
        professionalMockService.updateMyProfile({ full_name: '   ' }),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('actualiza las especialidades cuando la lista es válida', async () => {
      const updated = await professionalMockService.updateMyProfile({
        specialty_ids: ['spec-tableros'],
      });

      expect(updated.specialties).toHaveLength(1);
      expect(updated.specialties[0].id).toBe('spec-tableros');
    });

    it('rechaza con 400 si la lista de especialidades está vacía', async () => {
      await expect(
        professionalMockService.updateMyProfile({ specialty_ids: [] }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'Debe conservar al menos una especialidad.',
      });
    });

    it('rechaza con 404 si alguna especialidad no existe', async () => {
      await expect(
        professionalMockService.updateMyProfile({ specialty_ids: ['spec-inexistente'] }),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Especialidad con id spec-inexistente no encontrada.',
      });
    });
  });

  describe('uploadMyProfilePhoto', () => {
    it('asocia la URL del archivo almacenado al perfil', async () => {
      const file = new File([new Uint8Array(16)], 'avatar.jpg', { type: 'image/jpeg' });

      const updated = await professionalMockService.uploadMyProfilePhoto(file);

      expect(updated.profileImageUrl).toMatch(/^\/media\/mock-avatar-\d+\.jpg$/);

      const profile = await professionalMockService.getMyProfile();
      expect(profile.profileImageUrl).toBe(updated.profileImageUrl);
    });

    it('rechaza con 415 un archivo que no es una imagen JPG, JPEG, PNG o WEBP', async () => {
      const file = new File([new Uint8Array(16)], 'documento.pdf', {
        type: 'application/pdf',
      });

      await expect(professionalMockService.uploadMyProfilePhoto(file)).rejects.toMatchObject({
        statusCode: 415,
      });
    });

    it('rechaza con 413 un archivo que supera los 5 MB', async () => {
      const largeContent = new Uint8Array(MAX_FILE_SIZE_BYTES + 1);
      const largeFile = new File([largeContent], 'grande.png', { type: 'image/png' });

      await expect(professionalMockService.uploadMyProfilePhoto(largeFile)).rejects.toMatchObject({
        statusCode: 413,
      });
    });
  });

  describe('createCredential', () => {
    it('agrega una nueva credencial con estado PENDING', async () => {
      const result = await professionalMockService.createCredential({
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Curso de Seguridad Eléctrica',
        issuer: 'UTN',
        licenseNumber: 'UTN-2025',
        year: 2025,
      });

      expect(result).toMatchObject({
        type: 'TECHNICAL_CERTIFICATION',
        title: 'Curso de Seguridad Eléctrica',
        issuer: 'UTN',
        licenseNumber: 'UTN-2025',
        year: 2025,
        status: 'PENDING',
        documentUrl: null,
      });

      const profile = await professionalMockService.getMyProfile();
      expect(profile.credentials.some((c) => c.id === result.id)).toBe(true);
    });

    it('rechaza con 400 si el título está vacío', async () => {
      await expect(
        professionalMockService.createCredential({
          type: 'TECHNICAL_CERTIFICATION',
          title: '   ',
        }),
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'El título de la credencial es obligatorio.',
      });
    });
  });

  describe('uploadCredentialDocument y getCredentialDocument', () => {
    it('sube un comprobante válido y permite descargarlo como Blob', async () => {
      const file = new File(['contenido de prueba en pdf'], 'matricula.pdf', {
        type: 'application/pdf',
      });

      const uploadResult = await professionalMockService.uploadCredentialDocument('cred-1', file);
      expect(uploadResult).toMatchObject({
        id: 'cred-1',
        status: 'PENDING',
        documentUrl:
          '/api/v1/professionals/f47ac10b-58cc-4372-a567-0e02b2c3d479/credentials/cred-1/document',
      });

      const downloadedBlob = await professionalMockService.getCredentialDocument(
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
        'cred-1',
      );
      expect(downloadedBlob).toBe(file);
      expect(downloadedBlob.size).toBe(file.size);
    });

    it('rechaza con 404 si la credencial no existe al subir documento', async () => {
      const file = new File(['contenido'], 'doc.pdf', { type: 'application/pdf' });
      await expect(
        professionalMockService.uploadCredentialDocument('cred-inexistente', file),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Credencial no encontrada.',
      });
    });

    it('rechaza con 400 si el archivo a subir está vacío', async () => {
      const emptyFile = new File([], 'vacio.pdf', { type: 'application/pdf' });
      await expect(
        professionalMockService.uploadCredentialDocument('cred-1', emptyFile),
      ).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('rechaza con 415 si el formato no está permitido', async () => {
      const txtFile = new File(['texto'], 'archivo.txt', { type: 'text/plain' });
      await expect(
        professionalMockService.uploadCredentialDocument('cred-1', txtFile),
      ).rejects.toMatchObject({
        statusCode: 415,
      });
    });

    it('rechaza con 413 si el archivo supera el límite de 5 MB', async () => {
      const largeContent = new Uint8Array(MAX_FILE_SIZE_BYTES + 1);
      const largeFile = new File([largeContent], 'pesado.pdf', { type: 'application/pdf' });

      await expect(
        professionalMockService.uploadCredentialDocument('cred-1', largeFile),
      ).rejects.toMatchObject({
        statusCode: 413,
      });
    });

    it('rechaza con 404 al descargar si no hay documento cargado', async () => {
      await expect(
        professionalMockService.getCredentialDocument(
          'f47ac10b-58cc-4372-a567-0e02b2c3d479',
          'cred-1',
        ),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Documento no encontrado.',
      });
    });

    it('rechaza con 404 al descargar si el profesional no existe', async () => {
      await expect(
        professionalMockService.getCredentialDocument('uuid-desconocido', 'cred-1'),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Profesional no encontrado.',
      });
    });
  });

  describe('getProfessionalProfile (vista pública US 31)', () => {
    it('obtiene la ficha pública sin datos sensibles como phone o active', async () => {
      const publicProfile = await professionalMockService.getProfessionalProfile(
        'f47ac10b-58cc-4372-a567-0e02b2c3d479',
      );

      expect(publicProfile.id).toBe('f47ac10b-58cc-4372-a567-0e02b2c3d479');
      expect(publicProfile.fullName).toBe('Mariano Rodríguez');
      expect((publicProfile as unknown as Record<string, unknown>).phone).toBeUndefined();
      expect((publicProfile as unknown as Record<string, unknown>).active).toBeUndefined();
      expect(publicProfile.trades).toHaveLength(1);
      expect(publicProfile.specialties).toHaveLength(2);
      expect(publicProfile.credentials).toHaveLength(1);
    });

    it('rechaza con 404 si el profesional no existe', async () => {
      await expect(
        professionalMockService.getProfessionalProfile('uuid-desconocido'),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Profesional no encontrado.',
      });
    });

    it('rechaza con 404 si el profesional está inactivo (active === false)', async () => {
      await professionalMockService.updateMyProfile({ active: false });

      await expect(
        professionalMockService.getProfessionalProfile('f47ac10b-58cc-4372-a567-0e02b2c3d479'),
      ).rejects.toMatchObject({
        statusCode: 404,
        message: 'Profesional no disponible o inactivo.',
      });
    });
  });

  describe('reset', () => {
    it('restaura el perfil inicial y limpia documentos cargados', async () => {
      await professionalMockService.updateMyProfile({
        full_name: 'Nombre Cambiado',
        active: false,
      });
      const file = new File(['data'], 'test.pdf', { type: 'application/pdf' });
      await professionalMockService.uploadCredentialDocument('cred-1', file);

      professionalMockService.reset();

      const profile = await professionalMockService.getMyProfile();
      expect(profile.fullName).toBe('Mariano Rodríguez');
      expect(profile.active).toBe(true);

      await expect(
        professionalMockService.getCredentialDocument(
          'f47ac10b-58cc-4372-a567-0e02b2c3d479',
          'cred-1',
        ),
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });
});
