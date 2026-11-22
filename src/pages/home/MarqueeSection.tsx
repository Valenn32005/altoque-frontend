

/* ─── Banda en movimiento ──────────────────────────────────────────────── */
const MARQUEE_PHRASES = ['¡Sumate!', 'Pedí al toque', 'Ofrecé tu oficio', 'Resolvelo hoy'];

function MarqueeRow({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div
      aria-hidden={duplicate ? 'true' : undefined}
      className={`flex flex-none items-center ${duplicate ? 'landing-marquee-dup' : ''}`}
    >
      {MARQUEE_PHRASES.map((phrase) => (
        <span
          key={phrase}
          className="whitespace-nowrap px-6 font-heading text-4xl font-extrabold tracking-tight sm:text-6xl"
        >
          {phrase} <span className="opacity-60">·</span>
        </span>
      ))}
    </div>
  );
}

export function MarqueeSection() {
  return (
    <section
      aria-label="Sumate a AlToque"
      className="overflow-hidden bg-brand-green py-8 text-white sm:py-10"
    >
      <div className="landing-marquee-track">
        <MarqueeRow />
        <MarqueeRow duplicate />
      </div>
    </section>
  );
}
