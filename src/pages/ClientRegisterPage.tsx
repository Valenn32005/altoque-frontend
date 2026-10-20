import { RegisterPage } from './RegisterPage';

/**
 * Acceso directo al registro de cliente. Comparte la misma vista unificada
 * que el registro profesional y permite alternar de rol desde la pantalla.
 */
export function ClientRegisterPage() {
  return <RegisterPage initialRole="client" />;
}
