import { Link } from 'react-router-dom';
import { TERMS_AND_CONDITIONS_PATH } from '../../constants/routes';

interface FooterColumn {
  readonly title: string;
  readonly links: ReadonlyArray<{ label: string; to?: string; href?: string }>;
}

const COLUMNS: readonly FooterColumn[] = [
  {
    title: 'AlToque',
    links: [
      { label: 'Cómo funciona', href: '#como-funciona' },
      { label: 'Pago seguro', href: '#pago-resguardado' },
      { label: 'Profesionales', href: '#profesionales' },
    ],
  },
  {
    title: 'Legal',
    links: [{ label: 'Términos y Condiciones', to: TERMS_AND_CONDITIONS_PATH }],
  },
  {
    title: 'Tu cuenta',
    links: [
      { label: 'Crear cuenta', to: '/registro' },
      { label: 'Iniciar sesión', to: '/login' },
      { label: 'Ofrecer mi oficio', to: '/registro/profesional' },
    ],
  },
];

const linkClass = 'text-sm font-medium text-white/75 transition-colors hover:text-white';

/** Footer en columnas de la portada. */
export function LandingFooter() {
  return (
    <footer className="bg-brand-night text-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-4 py-16 sm:px-8 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <p className="text-2xl font-extrabold tracking-tight">AlToque</p>
          <p className="mt-3 max-w-xs text-sm font-medium text-white/70">
            Del boca a boca a encontrar, al toque, quién te lo resuelve.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">{column.title}</h2>
            <ul className="m-0 mt-4 grid list-none gap-3 p-0">
              {column.links.map(({ label, to, href }) => (
                <li key={label}>
                  {to ? (
                    <Link to={to} className={linkClass}>
                      {label}
                    </Link>
                  ) : (
                    <a href={href} className={linkClass}>
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/15 px-4 py-5 text-center text-xs font-medium text-white/60 sm:px-8">
        © {new Date().getFullYear()} AlToque · Marketplace de servicios
      </div>
    </footer>
  );
}
