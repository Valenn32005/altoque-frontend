import './logo-animado.css';

type Props = {
  role?: 'client' | 'professional'; // verde / azul
  cycleSeconds?: number;            // cada cuánto cae el rayo (10–15 s recomendado)
};

export default function LogoAnimado({ role = 'client', cycleSeconds = 12 }: Props) {
  return (
    <span
      className="alt-logo"
      data-role={role}
      style={{ ['--alt-cycle' as string]: `${cycleSeconds}s` }}
      aria-label="AlToque"
    >
      <svg className="alt-logo__strike" aria-hidden="true" width="44" height="90" viewBox="0 0 44 90">
        <polyline points="24,0 14,30 28,34 16,64 22,64" fill="none" stroke="#FDE047" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      <span className="alt-logo__tile">
        <svg width="36" height="36" viewBox="0 0 24 24" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
          <polygon className="alt-logo__bolt" points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
        </svg>
      </span>
      <span className="alt-logo__word">AlToque</span>
    </span>
  );
}
