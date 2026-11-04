import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearPendingRegistrationUser,
  consumePendingRegistrationUser,
  peekPendingRegistrationRole,
  savePendingRegistrationUser,
} from './pendingRegistration';

const STORAGE_KEY = 'al_toque_pending_registration';

describe('pendingRegistration service', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('guarda y consume un usuario pendiente con rol CLIENT', () => {
    savePendingRegistrationUser({
      id: 101,
      fullName: 'Carlos Cliente',
      email: 'carlos@ejemplo.com',
      role: 'CLIENT',
    });

    const storedRaw = localStorage.getItem(STORAGE_KEY);
    expect(storedRaw).toBeDefined();
    expect(JSON.parse(storedRaw!)).toEqual({
      id: 101,
      fullName: 'Carlos Cliente',
      email: 'carlos@ejemplo.com',
      role: 'CLIENT',
    });

    const consumed = consumePendingRegistrationUser();
    expect(consumed).toEqual({
      id: 101,
      fullName: 'Carlos Cliente',
      email: 'carlos@ejemplo.com',
      role: 'CLIENT',
    });

    // Se elimina tras el consumo
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('guarda y consume un usuario pendiente con rol PROFESSIONAL', () => {
    savePendingRegistrationUser({
      id: 202,
      fullName: 'Paula Profesional',
      email: 'paula@ejemplo.com',
      role: 'PROFESSIONAL',
    });

    const consumed = consumePendingRegistrationUser();
    expect(consumed).toEqual({
      id: 202,
      fullName: 'Paula Profesional',
      email: 'paula@ejemplo.com',
      role: 'PROFESSIONAL',
    });

    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('no serializa la clave role si viene undefined al guardar', () => {
    savePendingRegistrationUser({
      id: 303,
      fullName: 'Sin Rol',
      email: 'sinrol@ejemplo.com',
    });

    const storedRaw = localStorage.getItem(STORAGE_KEY);
    expect(storedRaw).toBeDefined();
    const parsed = JSON.parse(storedRaw!);
    expect(parsed).toEqual({
      id: 303,
      fullName: 'Sin Rol',
      email: 'sinrol@ejemplo.com',
    });
    expect('role' in parsed).toBe(false);

    const consumed = consumePendingRegistrationUser();
    expect(consumed).toEqual({
      id: 303,
      fullName: 'Sin Rol',
      email: 'sinrol@ejemplo.com',
    });
    expect(consumed?.role).toBeUndefined();
  });

  it('consume un registro legado guardado sin role (compatibilidad hacia atrás)', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        id: 404,
        fullName: 'Usuario Legado',
        email: 'legado@ejemplo.com',
      }),
    );

    const consumed = consumePendingRegistrationUser();
    expect(consumed).toEqual({
      id: 404,
      fullName: 'Usuario Legado',
      email: 'legado@ejemplo.com',
    });
    expect(consumed?.role).toBeUndefined();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('trata un rol inválido en almacenamiento como ausente sin descartar el registro', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        id: 505,
        fullName: 'Rol Inválido',
        email: 'invalido@ejemplo.com',
        role: 'ADMIN',
      }),
    );

    const consumed = consumePendingRegistrationUser();
    expect(consumed).toEqual({
      id: 505,
      fullName: 'Rol Inválido',
      email: 'invalido@ejemplo.com',
    });
    expect(consumed?.role).toBeUndefined();
  });

  it('devuelve null si no hay datos almacenados', () => {
    expect(consumePendingRegistrationUser()).toBeNull();
  });

  it('devuelve null y limpia el storage si el JSON es corrupto o no cumple la forma esperada', () => {
    localStorage.setItem(STORAGE_KEY, 'json-invalido-{{{');
    expect(consumePendingRegistrationUser()).toBeNull();

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        id: 'no-es-numero',
        fullName: 'Incompleto',
        email: 'inc@ejemplo.com',
      }),
    );
    expect(consumePendingRegistrationUser()).toBeNull();
  });

  it('clearPendingRegistrationUser elimina cualquier dato pendiente', () => {
    savePendingRegistrationUser({
      id: 606,
      fullName: 'A Eliminar',
      email: 'eliminar@ejemplo.com',
    });
    expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();

    clearPendingRegistrationUser();
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  describe('peekPendingRegistrationRole', () => {
    it('devuelve el rol PROFESSIONAL sin borrar nada del storage', () => {
      savePendingRegistrationUser({
        id: 707,
        fullName: 'Paula Profesional',
        email: 'paula@ejemplo.com',
        role: 'PROFESSIONAL',
      });

      expect(peekPendingRegistrationRole()).toBe('PROFESSIONAL');
      // No borra los datos
      expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
      expect(consumePendingRegistrationUser()?.role).toBe('PROFESSIONAL');
    });

    it('devuelve el rol CLIENT sin borrar nada del storage', () => {
      savePendingRegistrationUser({
        id: 708,
        fullName: 'Carlos Cliente',
        email: 'carlos@ejemplo.com',
        role: 'CLIENT',
      });

      expect(peekPendingRegistrationRole()).toBe('CLIENT');
      expect(localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    });

    it('devuelve null si no hay datos o el rol es inválido o no existe', () => {
      expect(peekPendingRegistrationRole()).toBeNull();

      savePendingRegistrationUser({
        id: 709,
        fullName: 'Sin Rol',
        email: 'sinrol@ejemplo.com',
      });
      expect(peekPendingRegistrationRole()).toBeNull();

      localStorage.setItem(STORAGE_KEY, JSON.stringify({ role: 'ADMIN' }));
      expect(peekPendingRegistrationRole()).toBeNull();
    });
  });
});
