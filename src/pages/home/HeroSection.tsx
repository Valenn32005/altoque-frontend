import { Link } from 'react-router-dom';

/* ─── Hero a pantalla completa ─────────────────────────────────────────── */
export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-title"
      className="landing-hero relative flex min-h-screen flex-col items-center justify-center px-4 pb-24 pt-28 text-center text-white sm:px-8"
    >
      <h1 id="hero-title" className="landing-hero-title max-w-5xl">
        Resolvelo, al toque.
      </h1>
      <p className="landing-body mt-6 text-lg text-white/90 sm:text-xl">
        Plomeros, electricistas, gasistas y más, cerca tuyo. Con el pago a salvo.
      </p>
      <div className="mt-10 flex w-full max-w-md flex-col gap-4 sm:w-auto sm:max-w-none sm:flex-row">
        <Link
          to="/registro"
          className="landing-btn bg-white text-brand-blue-dark shadow-lg"
        >
          Crear cuenta
        </Link>
        <a href="#que-es" className="landing-btn landing-btn-outline text-white">
          Elegir mi rol
        </a>
      </div>
      <a
        href="#categorias"
        className="landing-scroll-hint absolute bottom-8 text-sm font-semibold text-white/85 hover:text-white"
      >
        Descubrí más <span aria-hidden="true">↓</span>
      </a>
    </section>
  );
}
