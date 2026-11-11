/** Tests de la tarjeta visual decorativa del checkout (US 13). */
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CardVisual } from './CardVisual';

describe('CardVisual', () => {
  it('vacía muestra el marcador atenuado, el rótulo y los valores por defecto', () => {
    render(<CardVisual number="" name="" expiry="" />);

    expect(screen.getByText('Tarjeta de crédito/débito')).toBeInTheDocument();
    const number = screen.getByTestId('card-visual-number');
    expect(number).toHaveTextContent('•••• •••• •••• ••••');
    expect(number.className).toContain('opacity-');
    expect(screen.getByText('Titular')).toBeInTheDocument();
    expect(screen.getByText('Vence')).toBeInTheDocument();
    expect(screen.getByTestId('card-visual-name')).toHaveTextContent('NOMBRE APELLIDO');
    expect(screen.getByTestId('card-visual-expiry')).toHaveTextContent('MM/AA');
  });

  it('refleja lo escrito y agrupa el número de a 4 dígitos', () => {
    render(<CardVisual number="11112222" name="ANA PRUEBA" expiry="12/30" />);

    const number = screen.getByTestId('card-visual-number');
    expect(number).toHaveTextContent('1111 2222');
    expect(number.className).not.toContain('opacity-40');
    expect(screen.getByTestId('card-visual-name')).toHaveTextContent('ANA PRUEBA');
    expect(screen.getByTestId('card-visual-expiry')).toHaveTextContent('12/30');
  });

  it('usa el gradiente verde de marca y ningún azul ni teal', () => {
    const { container } = render(<CardVisual number="" name="" expiry="" />);
    const root = container.firstElementChild as HTMLElement;

    expect(root.className).toContain('from-brand-green');
    expect(root.className).toContain('to-brand-green-dark');
    // Proporciones de una tarjeta real (85,6 × 54 mm), con ancho acotado y centrada.
    expect(root.className).toContain('aspect-[85.6/54]');
    expect(root.className).toContain('max-w-[380px]');
    expect(root.className).toContain('mx-auto');
    expect(root.className).not.toMatch(/min-h-/);
    expect(container.innerHTML).not.toMatch(/blue|teal|cyan|navy/);
  });

  it('es decorativa para los lectores de pantalla', () => {
    const { container } = render(<CardVisual number="1111" name="ANA" expiry="12/30" />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
