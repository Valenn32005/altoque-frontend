import { useState } from 'react';
import type { FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { LogoAnimado } from '../components/brand/LogoAnimado';
import { PasswordRequirementList } from '../components/auth/PasswordRequirementList';
import { getAuthErrorMessage, authService } from '../services/authService';
import { validatePassword } from '../utils/professionalRegistration';

/**
 * Recuperación de contraseña, paso 2: el enlace del correo trae el token en `?token=`.
 * El usuario elige una contraseña nueva con las mismas reglas del registro.
 */
export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      return;
    }
    const validation = validatePassword(password);
    if (validation) {
      setError(validation);
      return;
    }
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setError(null);
    setIsSubmitting(true);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="reg-view reg-recovery" aria-label="Restablecer contraseña">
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
                <ShieldCheck size={30} />
              </div>
              {!token ? (
                <>
                  <h2>Enlace no válido</h2>
                  <p className="sub">
                    El enlace para restablecer la contraseña no es válido. Pedí uno nuevo.
                  </p>
                  <Link to="/olvide-contrasena" className="go" style={{ textAlign: 'center' }}>
                    Pedir un enlace nuevo
                  </Link>
                </>
              ) : done ? (
                <>
                  <h2>¡Contraseña actualizada!</h2>
                  <p className="sub" role="status">
                    Ya podés iniciar sesión con tu contraseña nueva.
                  </p>
                  <Link to="/login" className="go" style={{ textAlign: 'center' }}>
                    Iniciar sesión
                  </Link>
                </>
              ) : (
                <form onSubmit={(event) => void handleSubmit(event)} noValidate>
                  <h2>Elegí una contraseña nueva</h2>
                  <label className="fl" htmlFor="reset-password">
                    Contraseña nueva
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                    />
                  </label>
                  <p className="hint">
                    De 8 a 20 caracteres, con al menos una mayúscula, una minúscula y un carácter
                    especial (/ # $ %).
                  </p>
                  <PasswordRequirementList password={password} />

                  <label className="fl" htmlFor="reset-password-confirm">
                    Repetí la contraseña
                    <input
                      id="reset-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                    />
                  </label>
                  <label className="showpw">
                    <input
                      type="checkbox"
                      checked={showPassword}
                      onChange={(event) => setShowPassword(event.target.checked)}
                    />
                    Mostrar contraseña
                  </label>

                  {error && (
                    <p className="err" role="alert">
                      {error}
                    </p>
                  )}
                  <button className="go mt-6" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Guardando...' : 'Cambiar contraseña'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
