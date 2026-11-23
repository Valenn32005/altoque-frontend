import { useState } from 'react';
import type { FormEvent } from 'react';
import { KeyRound, MailCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LogoAnimado } from '../components/brand/LogoAnimado';
import { authService } from '../services/authService';
import { validateEmail } from '../utils/professionalRegistration';

/**
 * Recuperación de contraseña, paso 1: el usuario ingresa su correo y, si la cuenta existe,
 * recibe un enlace de un solo uso. La respuesta es siempre la misma para no revelar qué
 * correos están registrados.
 */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateEmail(email);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await authService.forgotPassword(email);
      setSent(true);
    } catch {
      setError('No pudimos enviar el correo. Intentá nuevamente en unos minutos.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="reg-view reg-recovery" aria-label="Recuperar contraseña">
      <div className="brand-bar">
        <div className="logo inv">
          <LogoAnimado role="professional" surface="dark" scale={0.6} />
        </div>
      </div>

      <div className="reg-wrap">
        <div className="reg-lay">
          <div className="card-wrap">
            <div className="card">
              <div className="recovery-icon" aria-hidden="true">
                {sent ? <MailCheck size={30} /> : <KeyRound size={30} />}
              </div>
              {sent ? (
                <>
                  <h2>Revisá tu correo</h2>
                  <p className="sub" role="status">
                    Si el correo está registrado, te enviamos un enlace para restablecer tu
                    contraseña. El enlace vence en 1 hora.
                  </p>
                  <Link to="/login" className="go" style={{ textAlign: 'center' }}>
                    Volver a iniciar sesión
                  </Link>
                </>
              ) : (
                <form onSubmit={(event) => void handleSubmit(event)} noValidate>
                  <h2>¿Te olvidaste tu contraseña?</h2>
                  <p className="sub">
                    Ingresá el correo de tu cuenta y te enviamos un enlace para elegir una nueva.
                  </p>
                  <label className="fl" htmlFor="forgot-email">
                    Email
                    <input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="nombre@email.com"
                      autoComplete="email"
                      aria-invalid={error ? true : undefined}
                    />
                  </label>
                  {error && (
                    <p className="err" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="go mt-6" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Enviando...' : 'Enviar enlace'}
                  </button>
                  <p className="sub">
                    <Link to="/login" className="font-bold underline">
                      Volver a iniciar sesión
                    </Link>
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
