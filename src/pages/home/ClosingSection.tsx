import { Link } from 'react-router-dom';
import { Reveal } from '../../components/home/Reveal';
import { SECTION_PAD, INNER } from './homeShared';

/* ─── Cierre ───────────────────────────────────────────────────────────── */
export function ClosingSection() {
  return (
    <section id="empezar" className={`bg-brand-blue text-white ${SECTION_PAD}`}>
      <div className={`${INNER} text-center`}>
        <Reveal>
          <h2 className="landing-hero-title mx-auto max-w-4xl !text-[clamp(2.5rem,7vw,5rem)]">
            Resolvelo hoy, al toque.
          </h2>
          <p className="landing-body mx-auto mb-10 mt-5 text-lg text-white/85">
            Creá tu cuenta en minutos, ya sea para pedir un arreglo o para
            conseguir tus próximos trabajos.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to="/registro/cliente"
              className="landing-btn bg-brand-green text-white sm:!px-10 sm:!py-5"
            >
              Pedir un servicio
            </Link>
            <Link
              to="/registro/profesional"
              className="landing-btn bg-brand-paper text-brand-night sm:!px-10 sm:!py-5"
            >
              Ofrecer mi oficio
            </Link>
          </div>
          <p className="mt-8 text-base font-medium text-white/80">
            ¿Ya tenés cuenta?{' '}
            <Link to="/login" className="font-bold text-white underline underline-offset-2">
              Iniciá sesión
            </Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
