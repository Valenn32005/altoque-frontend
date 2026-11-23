import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TermsAndConditionsPage } from './TermsAndConditionsPage';

describe('TermsAndConditionsPage', () => {
  it('renderiza el título principal y la fecha de última actualización', () => {
    render(<TermsAndConditionsPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Términos y Condiciones de Uso' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Última actualización: 23 de noviembre de 2026')).toBeInTheDocument();
  });

  it('muestra los siete apartados legales requeridos', () => {
    render(<TermsAndConditionsPage />);

    const expectedSections = [
      '1. Normas generales de uso de la plataforma',
      '2. Relación entre clientes y profesionales',
      '3. Responsabilidades sobre los servicios',
      '4. Tratamiento y protección de datos personales',
      '5. Uso de la imagen de los profesionales',
      '6. Deslinde y limitación de responsabilidad',
      '7. Vigencia y modificaciones',
    ];

    expectedSections.forEach((title) => {
      expect(screen.getByRole('heading', { level: 2, name: title })).toBeInTheDocument();
    });
  });

  it('expone el contenido dentro de un elemento article accesible', () => {
    render(<TermsAndConditionsPage />);

    const article = screen.getByRole('article');
    expect(article).toHaveTextContent('AlToque actúa como un canal de vinculación digital');
    expect(article).toHaveTextContent('AlToque recopila y trata los datos personales');
    expect(article).toHaveTextContent('AlToque no será responsable por los daños');
  });
});
