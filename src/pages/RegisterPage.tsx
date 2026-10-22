import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ClientRegistrationFlow } from '../components/auth/ClientRegistrationFlow';
import { ProfessionalRegistrationFlow } from '../components/auth/professional/ProfessionalRegistrationFlow';
import { DASHBOARD_PATH } from '../constants/routes';

export type RegistrationRole = 'client' | 'professional';

interface RegisterPageProps {
  /** Rol preseleccionado por acceso directo. Sin rol se muestra el selector. */
  initialRole?: RegistrationRole;
}

interface RoleInfo {
  label: string;
  title: string;
  benefits: string[];
  icon: string;
}

const ROLE_INFO: Record<RegistrationRole, RoleInfo> = {
  client: {
    label: 'Soy cliente',
    title: 'Necesito resolver un problema en casa',
    benefits: [
      'Publicá lo que necesitás arreglar, con fotos',
      'Compará cotizaciones de profesionales de tu zona',
      'Pagá por la plataforma, con el dinero resguardado',
    ],
    icon: 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6',
  },
  professional: {
    label: 'Soy profesional',
    title: 'Ofrezco mis servicios de oficio',
    benefits: [
      'Mostrá tu experiencia y tus trabajos realizados',
      'Recibí solicitudes cercanas a tu zona y oficio',
      'Construí reputación con reseñas de clientes reales',
    ],
    icon: 'M3 8h18v11H3zM9 8V5h6v3M3 13h18',
  },
};

function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <div className={inverted ? 'logo inv' : 'logo'}>
      <span className="mark" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
        </svg>
      </span>
      AlToque
    </div>
  );
}

function BackButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="back" aria-label={label} onClick={onClick}>
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M19 12H5M11 6l-6 6 6 6" />
      </svg>
    </button>
  );
}

interface RoleChooserProps {
  onPick: (role: RegistrationRole) => void;
  onBack: () => void;
}

function RoleChooser({ onPick, onBack }: RoleChooserProps) {
  const [activeRole, setActiveRole] = useState<RegistrationRole>('client');

  const activate = (role: RegistrationRole) => setActiveRole(role);

  return (
    <section className="reg-choose" aria-label="Elegí cómo registrarte">
      <div className="chw">
        <div className="chtop">
          <Logo />
        </div>

        <div className="chm">
          <h1>¿Cómo querés usar AlToque?</h1>

          <div className="cards" data-a={activeRole === 'client' ? 'c' : 'p'}>
            <article
              className="k c"
              data-s="c"
              onMouseEnter={() => activate('client')}
              onFocus={() => activate('client')}
              onClick={() => activate('client')}
            >
              <svg className="bg" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" />
              </svg>
              <div className="lb">Soy cliente</div>
              <h2>Necesito resolver un problema en casa</h2>
              <span className="tap">Tocá para ver más</span>
              <div className="det">
                <ul>
                  {ROLE_INFO.client.benefits.map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="pick"
                  onClick={(event) => {
                    event.stopPropagation();
                    onPick('client');
                  }}
                >
                  Crear cuenta de cliente →
                </button>
              </div>
            </article>

            <article
              className="k p"
              data-s="p"
              onMouseEnter={() => activate('professional')}
              onFocus={() => activate('professional')}
              onClick={() => activate('professional')}
            >
              <svg className="bg" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 8h18v11H3zM9 8V5h6v3M3 13h18" />
              </svg>
              <div className="lb">Soy profesional</div>
              <h2>Ofrezco mis servicios de oficio</h2>
              <span className="tap">Tocá para ver más</span>
              <div className="det">
                <ul>
                  {ROLE_INFO.professional.benefits.map((benefit) => (
                    <li key={benefit}>{benefit}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="pick"
                  onClick={(event) => {
                    event.stopPropagation();
                    onPick('professional');
                  }}
                >
                  Crear cuenta de profesional →
                </button>
              </div>
            </article>
          </div>

          <p className="chf">
            ¿Ya tenés cuenta?{' '}
            <button type="button" className="lnk chin" onClick={onBack}>
              Ingresar
            </button>
          </p>
        </div>
      </div>

      <BackButton label="Volver" onClick={onBack} />
    </section>
  );
}

export function RegisterPage({ initialRole }: RegisterPageProps) {
  const { isAuthenticated, isInitializing } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<RegistrationRole | null>(initialRole ?? null);

  useEffect(() => {
    if (!isInitializing && isAuthenticated) {
      navigate(DASHBOARD_PATH, { replace: true });
    }
  }, [isAuthenticated, isInitializing, navigate]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  if (!role) {
    return (
      <RoleChooser
        onPick={(nextRole) => {
          setRole(nextRole);
          navigate(nextRole === 'client' ? '/registro/cliente' : '/registro/profesional');
        }}
        onBack={() => navigate('/')}
      />
    );
  }

  const info = ROLE_INFO[role];

  return (
    <section
      className={role === 'professional' ? 'reg-view reg-pro' : 'reg-view'}
      aria-label={role === 'client' ? 'Registro de cliente' : 'Registro de profesional'}
    >
      <BackButton
        label="Volver a elegir el rol"
        onClick={() => {
          setRole(null);
          navigate('/registro');
        }}
      />

      <div className="brand-bar">
        <Logo inverted />
      </div>

      <div className="reg-wrap">
        <div className="reg-lay">
          <div className="reg-info">
            <span className="lb">{info.label}</span>
            <h2>{info.title}</h2>
            <ul>
              {info.benefits.map((benefit) => (
                <li key={benefit}>{benefit}</li>
              ))}
            </ul>
          </div>

          <div className="card-wrap">
            <span className="peek" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d={info.icon} />
              </svg>
            </span>

            {role === 'client' ? <ClientRegistrationFlow /> : <ProfessionalRegistrationFlow />}
          </div>
        </div>
      </div>
    </section>
  );
}
