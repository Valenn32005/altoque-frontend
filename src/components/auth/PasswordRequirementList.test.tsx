import { render, screen } from '@testing-library/react';
import { PasswordRequirementList } from './PasswordRequirementList';

function requirement(label: string): HTMLElement {
  const item = screen.getByText(label).closest('li');
  if (!item) {
    throw new Error(`No se encontró el requisito: ${label}`);
  }
  return item;
}

describe('PasswordRequirementList', () => {
  it('marca todos los requisitos cuando la contraseña es válida', () => {
    render(<PasswordRequirementList password="Password123#" />);

    expect(requirement('Entre 8 y 20 caracteres')).toHaveAttribute('data-state', 'met');
    expect(requirement('Al menos una letra mayúscula')).toHaveAttribute('data-state', 'met');
    expect(requirement('Al menos una letra minúscula')).toHaveAttribute('data-state', 'met');
    expect(requirement('Solo caracteres permitidos (/ # $ %)')).toHaveAttribute(
      'data-state',
      'met',
    );
  });

  it('actualiza los requisitos en tiempo real', () => {
    const { rerender } = render(<PasswordRequirementList password="password" />);

    expect(requirement('Entre 8 y 20 caracteres')).toHaveAttribute('data-state', 'met');
    expect(requirement('Al menos una letra mayúscula')).toHaveAttribute('data-state', 'pending');
    expect(requirement('Al menos una letra minúscula')).toHaveAttribute('data-state', 'met');
    expect(requirement('Solo caracteres permitidos (/ # $ %)')).toHaveAttribute(
      'data-state',
      'met',
    );
    expect(requirement('Al menos un carácter especial (/ # $ %)')).toHaveAttribute(
      'data-state',
      'pending',
    );

    rerender(<PasswordRequirementList password="Pass" />);

    expect(requirement('Entre 8 y 20 caracteres')).toHaveAttribute('data-state', 'pending');
    expect(requirement('Al menos una letra mayúscula')).toHaveAttribute('data-state', 'met');
    expect(requirement('Al menos una letra minúscula')).toHaveAttribute('data-state', 'met');
  });

  it('rechaza caracteres especiales no permitidos', () => {
    render(<PasswordRequirementList password="Password123*" />);

    expect(requirement('Solo caracteres permitidos (/ # $ %)')).toHaveAttribute(
      'data-state',
      'pending',
    );
  });

  it('separa el carácter especial del conjunto de caracteres permitidos', () => {
    render(<PasswordRequirementList password="Password123" />);

    expect(requirement('Solo caracteres permitidos (/ # $ %)')).toHaveAttribute(
      'data-state',
      'met',
    );
    expect(requirement('Al menos un carácter especial (/ # $ %)')).toHaveAttribute(
      'data-state',
      'pending',
    );
  });
});
