import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UserAvatar, getUserInitials } from './UserAvatar';

describe('UserAvatar', () => {
  it('muestra la foto cuando hay imageUrl', () => {
    render(<UserAvatar name="Martin Alonso" imageUrl="https://ejemplo.com/foto.png" />);

    const avatar = screen.getByTestId('user-avatar');
    expect(avatar.tagName).toBe('IMG');
    expect(avatar).toHaveAttribute('src', 'https://ejemplo.com/foto.png');
    expect(avatar).toHaveAttribute('loading', 'eager');
  });

  it('muestra las iniciales cuando no hay imageUrl', () => {
    render(<UserAvatar name="Martin Alonso" />);

    const avatar = screen.getByTestId('user-avatar');
    expect(avatar.tagName).toBe('SPAN');
    expect(avatar).toHaveTextContent('MA');
  });

  it('cae a las iniciales si la foto no carga', () => {
    render(<UserAvatar name="Martin Alonso" imageUrl="https://ejemplo.com/rota.png" />);

    fireEvent.error(screen.getByTestId('user-avatar'));

    const avatar = screen.getByTestId('user-avatar');
    expect(avatar.tagName).toBe('SPAN');
    expect(avatar).toHaveTextContent('MA');
  });

  it('calcula las iniciales con el primer y segundo nombre', () => {
    expect(getUserInitials('  martin   alonso  ')).toBe('MA');
    expect(getUserInitials('')).toBe('AL');
  });

  describe('color de las iniciales según el rol', () => {
    it('por defecto usa el verde de marca (cliente), sin azul', () => {
      render(<UserAvatar name="Mailen Gonzalez" />);

      const avatar = screen.getByTestId('user-avatar');
      expect(avatar.className).toMatch(/bg-brand-green-tint/);
      expect(avatar.className).toMatch(/text-brand-green/);
      expect(avatar.className).not.toMatch(/blue/);
    });

    it('con tone="blue" usa el azul de marca (profesional), sin verde', () => {
      render(<UserAvatar name="Mailen Gonzalez" tone="blue" />);

      const avatar = screen.getByTestId('user-avatar');
      expect(avatar.className).toMatch(/bg-brand-blue-tint/);
      expect(avatar.className).toMatch(/text-brand-blue/);
      expect(avatar.className).not.toMatch(/green/);
    });
  });
});
