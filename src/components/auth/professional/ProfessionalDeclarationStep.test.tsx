import { fireEvent, render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import type { Trade } from '../../../types/auth';
import type { ProfessionalFieldErrors } from '../../../types/professionalRegistration';
import { ProfessionalDeclarationStep } from './ProfessionalDeclarationStep';

const TRADES: Trade[] = [
  { code: 'electricidad', name: 'Electricidad' },
  { code: 'plomeria', name: 'Plomería' },
];

const DECLARATION =
  'Yo, Ana Pérez, declaro bajo juramento que cuento con la experiencia necesaria para ejercer el/los oficio/s: Electricidad, Plomería.';

interface HarnessProps {
  accepted?: boolean;
  termsAccepted?: boolean;
  errors?: ProfessionalFieldErrors;
  formError?: string | null;
  isDuplicateEmail?: boolean;
  isDuplicateDni?: boolean;
  isSubmitting?: boolean;
  requiresGoogleReauth?: boolean;
  onAcceptedChange?: (accepted: boolean) => void;
  onTermsAcceptedChange?: (termsAccepted: boolean) => void;
  onBack?: () => void;
  onCorrectEmail?: () => void;
  onSubmit?: () => void;
  onResendVerification?: (email: string) => Promise<void>;
}

function renderStep(overrides: HarnessProps = {}) {
  const props = {
    accepted: true,
    termsAccepted: true,
    errors: {},
    formError: null,
    isDuplicateEmail: false,
    isDuplicateDni: false,
    isSubmitting: false,
    requiresGoogleReauth: false,
    onAcceptedChange: vi.fn(),
    onTermsAcceptedChange: vi.fn(),
    onBack: vi.fn(),
    onCorrectEmail: vi.fn(),
    onSubmit: vi.fn(),
    ...overrides,
  };

  render(
    <ProfessionalDeclarationStep
      fullName="Ana Pérez"
      email="ana@example.com"
      selectedTrades={TRADES}
      declarationText={DECLARATION}
      accepted={props.accepted}
      termsAccepted={props.termsAccepted}
      errors={props.errors}
      formError={props.formError}
      isDuplicateEmail={props.isDuplicateEmail}
      isDuplicateDni={props.isDuplicateDni}
      isSubmitting={props.isSubmitting}
      requiresGoogleReauth={props.requiresGoogleReauth}
      onAcceptedChange={props.onAcceptedChange}
      onTermsAcceptedChange={props.onTermsAcceptedChange}
      onBack={props.onBack}
      onCorrectEmail={props.onCorrectEmail}
      onSubmit={props.onSubmit}
      onResendVerification={props.onResendVerification}
    />,
  );

  return props;
}

describe('ProfessionalDeclarationStep', () => {
  it('muestra el texto exacto de la declaración y los oficios', () => {
    renderStep();

    expect(screen.getByRole('heading', { name: 'Un paso más' })).toBeInTheDocument();
    expect(screen.getByText(DECLARATION)).toBeInTheDocument();
    expect(screen.getByText('Electricidad')).toBeInTheDocument();
    expect(screen.getByText('Plomería')).toBeInTheDocument();
  });

  it('deshabilita Crear cuenta sin aceptación y permite enviar con aceptación', () => {
    const props = renderStep({ accepted: false });

    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();

    fireEvent.click(screen.getByLabelText('Acepto la declaración jurada'));
    expect(props.onAcceptedChange).toHaveBeenCalledWith(true);
  });

  it('deshabilita Crear cuenta si no se aceptan los Términos y Condiciones aunque la declaración esté aceptada', () => {
    const props = renderStep({ accepted: true, termsAccepted: false });

    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();

    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /Acepto los Términos y Condiciones de AlToque/i,
      }),
    );
    expect(props.onTermsAcceptedChange).toHaveBeenCalledWith(true);
  });

  it('envía solo si está aceptada', () => {
    const props = renderStep();

    fireEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('vuelve al paso anterior', () => {
    const props = renderStep();

    fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
    expect(props.onBack).toHaveBeenCalledTimes(1);
  });

  it('bloquea el envío mientras se envía o cuando Google requiere reautorización', () => {
    const { unmount } = render(
      <ProfessionalDeclarationStep
        fullName="Ana Pérez"
        email="ana@example.com"
        selectedTrades={TRADES}
        declarationText={DECLARATION}
        accepted
        errors={{}}
        formError={null}
        isDuplicateEmail={false}
        isDuplicateDni={false}
        isSubmitting
        requiresGoogleReauth={false}
        onAcceptedChange={vi.fn()}
        onBack={vi.fn()}
        onCorrectEmail={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /Creando cuenta/ })).toBeDisabled();
    unmount();

    renderStep({ requiresGoogleReauth: true });
    expect(screen.getByRole('button', { name: 'Crear cuenta' })).toBeDisabled();
  });

  it('muestra el error de aceptación y el error de oficios', () => {
    renderStep({
      accepted: false,
      errors: {
        declaration_accepted: 'Debés aceptar la declaración jurada para crear tu cuenta.',
        trades: 'Uno de los oficios seleccionados ya no está disponible. Elegí otro.',
      },
    });

    expect(
      screen.getByText('Debés aceptar la declaración jurada para crear tu cuenta.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Uno de los oficios seleccionados ya no está disponible. Elegí otro.'),
    ).toBeInTheDocument();
  });

  it('ofrece corregir el correo y reenviar la verificación ante un duplicado', async () => {
    const onCorrectEmail = vi.fn();
    const onResendVerification = vi.fn().mockResolvedValue(undefined);
    renderStep({
      isDuplicateEmail: true,
      formError: 'Ya existe una cuenta de AlToque con ese correo.',
      onCorrectEmail,
      onResendVerification,
    });

    expect(
      screen.getByText('Ya existe una cuenta de AlToque con ese correo.'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Corregir correo' }));
    expect(onCorrectEmail).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Reenviar verificación' }));
    expect(onResendVerification).toHaveBeenCalledWith('ana@example.com');
  });

  it('muestra el error de DNI duplicado con opción de corregir datos', () => {
    const onBack = vi.fn();
    renderStep({
      errors: { dni: 'Ya existe una cuenta con ese DNI.' },
      isDuplicateDni: true,
      onBack,
    });

    expect(screen.getByText('Ya existe una cuenta con ese DNI.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Corregir datos' }));
    expect(onBack).toHaveBeenCalled();
  });

  it('la última fila de acciones tiene la clase actions--main y contiene los botones Volver y Crear cuenta', () => {
    const { container } = render(
      <ProfessionalDeclarationStep
        fullName="Ana Pérez"
        email="ana@example.com"
        selectedTrades={TRADES}
        declarationText={DECLARATION}
        accepted
        termsAccepted
        errors={{}}
        formError={null}
        isDuplicateEmail={false}
        isDuplicateDni={false}
        isSubmitting={false}
        requiresGoogleReauth={false}
        onAcceptedChange={vi.fn()}
        onBack={vi.fn()}
        onCorrectEmail={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    const mainActions = container.querySelector('.actions.actions--main');
    expect(mainActions).toBeInTheDocument();

    const volverButton = screen.getByRole('button', { name: 'Volver' });
    const crearCuentaButton = screen.getByRole('button', { name: 'Crear cuenta' });

    expect(mainActions).toContainElement(volverButton);
    expect(mainActions).toContainElement(crearCuentaButton);
  });
});
