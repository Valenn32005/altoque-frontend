import { RegisterPage } from './RegisterPage';

/**
 * Acceso directo al registro profesional. Comparte la misma vista unificada
 * que el registro de cliente y permite alternar de rol desde la pantalla.
 */
export function ProfessionalRegisterPage() {
  return <RegisterPage initialRole="professional" />;
}
