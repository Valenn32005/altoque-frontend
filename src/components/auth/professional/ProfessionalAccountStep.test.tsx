import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import type { Trade } from '../../../types/auth';
import type {
  GoogleAuthState,
  ProfessionalAccountValues,
  ProfessionalFieldErrors,
} from '../../../types/professionalRegistration';
import { ProfessionalAccountStep } from './ProfessionalAccountStep';

const TRADES: Trade[] = [
  { code: 'electricidad', name: 'Electricidad' },
  { code: 'plomeria', name: 'Plomería' },
];

const GOOGLE_READY: GoogleAuthState = {
  status: 'ready',
  idToken: 'google-token',
  identity: { full_name: 'Martín Gómez', email: 'martin@example.com' },
  identityLocked: true,
  error: null,
};

interface HarnessProps {
  initialValues?: Partial<ProfessionalAccountValues>;
  initialSelected?: string[];
  errors?: ProfessionalFieldErrors;
  method?: 'email' | 'google';
  google?: GoogleAuthState;
  onContinue?: () => void;
}

function Harness({
  initialValues,
  initialSelected = [],
  errors = {},
  method = 'email',
  google = { status: 'idle', idToken: null, identity: null, identityLocked: false, error: null },
  onContinue = vi.fn(),
}: HarnessProps) {
  const [values, setValues] = useState<ProfessionalAccountValues>({
    full_name: '',
    email: '',
    password: '',
    dni: '',
    ...initialValues,
  });
  const [selectedCodes, setSelectedCodes] = useState(initialSelected);

  return (
    <ProfessionalAccountStep
      values={values}
      errors={errors}
      catalog={{ status: 'success', trades: TRADES, error: null }}
      selectedCodes={selectedCodes}
      method={method}
      google={google}
      onChange={(field, value) => setValues((current) => ({ ...current, [field]: value }))}
      onBlur={() => undefined}
      onToggleTrade={(code) =>
        setSelectedCodes((current) =>
          current.includes(code) ? current.filter((item) => item !== code) : [...current, code],
        )
      }
      onRetryCatalog={() => undefined}
      onContinue={onContinue}
      onGoogleIdentity={() => undefined}
      onGoogleStatusChange={() => undefined}
    />
  );
}

function fillValid(values: Partial<ProfessionalAccountValues> = {}) {
  fireEvent.change(screen.getByLabelText('Nombre completo'), {
    target: { value: values.full_name ?? 'Ana Pérez' },
  });
  fireEvent.change(screen.getByLabelText('Email'), {
    target: { value: values.email ?? 'ana@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Contraseña'), {
    target: { value: values.password ?? 'Password1#' },
  });
  fireEvent.change(screen.getByLabelText('DNI'), {
    target: { value: values.dni ?? '12345678' },
  });
}

describe('ProfessionalAccountStep', () => {
  it('muestra el título y los campos del paso 1', () => {
    render(<Harness />);

    expect(screen.getByRole('heading', { name: 'Datos de cuenta' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nombre completo')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña')).toBeInTheDocument();
    expect(screen.getByLabelText('DNI')).toBeInTheDocument();
    expect(
      screen.getByText('Ingresá 7 u 8 números, sin puntos ni espacios.'),
    ).toBeInTheDocument();
  });

  it('limpia el DNI de puntos, espacios y guiones', () => {
    render(<Harness />);
    const dni = screen.getByLabelText('DNI');

    fireEvent.change(dni, { target: { value: '12.345.678' } });
    expect(dni).toHaveValue('12345678');

    fireEvent.change(dni, { target: { value: '12 345 678' } });
    expect(dni).toHaveValue('12345678');

    fireEvent.change(dni, { target: { value: '12-345-678' } });
    expect(dni).toHaveValue('12345678');
  });

  it('conserva los 9 dígitos de un DNI pegado con separadores y muestra el error', () => {
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);

    const dni = screen.getByLabelText('DNI');
    fireEvent.paste(dni, {
      clipboardData: { getData: () => '123.456.789' },
    });

    expect(dni).toHaveValue('123456789');
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('acepta DNI de 7 y 8 dígitos y rechaza 6 y 9', () => {
    render(<Harness />);
    const dni = screen.getByLabelText('DNI');

    fireEvent.change(dni, { target: { value: '1234567' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(
      screen.queryByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).not.toBeInTheDocument();

    fireEvent.change(dni, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();

    fireEvent.change(dni, { target: { value: '123456789' } });
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(
      screen.getByText('El DNI debe tener 7 u 8 dígitos, sin puntos ni espacios.'),
    ).toBeInTheDocument();
  });

  it('muestra cinco indicadores de contraseña y alterna Mostrar contraseña', () => {
    render(<Harness />);

    const requirements = screen
      .getByLabelText('Requisitos de la contraseña')
      .querySelectorAll('li');
    expect(requirements).toHaveLength(5);

    const password = screen.getByLabelText('Contraseña');
    expect(password).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByLabelText('Mostrar contraseña'));
    expect(password).toHaveAttribute('type', 'text');
  });

  it('bloquea el avance sin oficios seleccionados', () => {
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);
    fillValid();

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByText('Elegí al menos un oficio.')).toBeInTheDocument();
    expect(onContinue).not.toHaveBeenCalled();
  });

  it('continúa con datos válidos y un oficio', () => {
    const onContinue = vi.fn();
    render(<Harness onContinue={onContinue} />);
    fillValid();

    fireEvent.click(screen.getByRole('button', { name: 'Elegí tus oficios' }));
    fireEvent.click(screen.getByLabelText('Electricidad'));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('con Google deja nombre y email de solo lectura y exige contraseña y DNI', () => {
    render(
      <Harness
        method="google"
        google={GOOGLE_READY}
        initialValues={{
          full_name: 'Martín Gómez',
          email: 'martin@example.com',
        }}
      />,
    );

    expect(screen.getByLabelText('Nombre completo')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Nombre completo')).toHaveAttribute('aria-readonly', 'true');
    expect(screen.getByLabelText('Email')).toHaveAttribute('readonly');
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-readonly', 'true');
    expect(screen.getByLabelText('Contraseña')).not.toHaveAttribute('readonly');
    expect(screen.getByLabelText('DNI')).not.toHaveAttribute('readonly');

    fireEvent.click(screen.getByRole('button', { name: 'Elegí tus oficios' }));
    fireEvent.click(screen.getByLabelText('Electricidad'));
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(
      screen.getByText('La contraseña debe tener entre 8 y 20 caracteres.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu DNI.')).toBeInTheDocument();
  });
});
