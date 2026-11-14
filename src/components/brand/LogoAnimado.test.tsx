import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LogoAnimado } from './LogoAnimado';

describe('LogoAnimado', () => {
  it('muestra el logo con el rayo, el nombre y el color del rol', () => {
    render(<LogoAnimado role="professional" />);

    const logo = screen.getByRole('img', { name: 'AlToque' });
    expect(logo).toHaveAttribute('data-role', 'professional');
    expect(logo).toHaveAttribute('data-surface', 'dark');
    expect(logo.querySelector('.alt-logo__strike')).not.toBeNull();
    expect(logo.querySelector('.alt-logo__bolt')).not.toBeNull();
    expect(logo.querySelector('.alt-logo__word')).toHaveTextContent('AlToque');
  });

  it('permite ocultar el nombre, cambiar de superficie, ciclo y escala', () => {
    render(<LogoAnimado showWord={false} surface="light" cycleSeconds={10} scale={0.5} />);

    const logo = screen.getByRole('img', { name: 'AlToque' });
    expect(logo.querySelector('.alt-logo__word')).toBeNull();
    expect(logo).toHaveAttribute('data-surface', 'light');
    expect(logo.style.getPropertyValue('--alt-cycle')).toBe('10s');
    expect(logo.style.getPropertyValue('--alt-k')).toBe('0.5');
  });
});
