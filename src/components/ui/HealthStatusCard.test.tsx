import { render, screen } from '@testing-library/react';
import { StatusBadge } from './StatusBadge';
import { HealthStatusCard } from './HealthStatusCard';

describe('StatusBadge', () => {
  it('muestra "Operativo" para status UP', () => {
    render(<StatusBadge status="UP" />);
    expect(screen.getByText('Operativo')).toBeInTheDocument();
  });

  it('muestra "Caído" para status DOWN', () => {
    render(<StatusBadge status="DOWN" />);
    expect(screen.getByText('Caído')).toBeInTheDocument();
  });

  it('muestra label personalizado si se provee', () => {
    render(<StatusBadge status="UP" label="Conectado" />);
    expect(screen.getByText('Conectado')).toBeInTheDocument();
  });

  it('muestra "Verificando..." para status PENDING', () => {
    render(<StatusBadge status="PENDING" />);
    expect(screen.getByText('Verificando...')).toBeInTheDocument();
  });
});

describe('HealthStatusCard', () => {
  it('renderiza el título proporcionado', () => {
    render(<HealthStatusCard title="Base de Datos" status="UP" />);
    expect(screen.getByText('Base de Datos')).toBeInTheDocument();
  });

  it('renderiza el StatusBadge con el status correcto', () => {
    render(<HealthStatusCard title="Backend" status="DOWN" />);
    expect(screen.getByText('Caído')).toBeInTheDocument();
  });

  it('renderiza la descripción si se provee', () => {
    render(<HealthStatusCard title="Backend" status="UP" description="Versión 1.0.0" />);
    expect(screen.getByText('Versión 1.0.0')).toBeInTheDocument();
  });

  it('renderiza los detalles como pares clave-valor', () => {
    render(
      <HealthStatusCard
        title="DB"
        status="UP"
        details={{ database: 'PostgreSQL' }}
      />,
    );
    expect(screen.getByText('database')).toBeInTheDocument();
    expect(screen.getByText('PostgreSQL')).toBeInTheDocument();
  });
});
