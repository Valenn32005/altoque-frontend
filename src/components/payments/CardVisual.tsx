/**
 * Tarjeta visual decorativa del checkout (US 13). Refleja lo que el cliente escribe en
 * el formulario; no es un dato real ni se envía a ningún lado. Gradiente en verde de
 * marca (pantalla de cliente, sin azul ni teal). Tiene las proporciones de una tarjeta real
 * (85,6 × 54 mm) y va centrada en su contenedor.
 */
import { formatCardNumber } from '../../utils/cardValidation';

export interface CardVisualProps {
  /** Solo dígitos del número de tarjeta. */
  readonly number: string;
  readonly name: string;
  /** Vencimiento ya formateado (`MM/AA`). */
  readonly expiry: string;
  /** Color de la tarjeta: verde (cliente) o azul (profesional). */
  readonly accent?: 'green' | 'blue';
}

const EMPTY_NUMBER = '•••• •••• •••• ••••';

export function CardVisual({ number, name, expiry, accent = 'green' }: CardVisualProps) {
  const gradient =
    accent === 'blue'
      ? 'from-brand-blue to-brand-blue-dark'
      : 'from-brand-green to-brand-green-dark';
  const isEmpty = number.length === 0;
  return (
    <div
      aria-hidden="true"
      className={`mx-auto flex aspect-[85.6/54] w-full max-w-[380px] flex-col justify-between rounded-card bg-gradient-to-br ${gradient} p-5 text-white shadow-sm`}
    >
      <div className="text-xs font-medium uppercase tracking-[0.15em] opacity-75">
        Tarjeta de crédito/débito
      </div>
      <div
        data-testid="card-visual-number"
        className={`font-mono text-[18px] font-semibold tracking-[2px] sm:text-[22px] sm:tracking-[3px] ${isEmpty ? 'opacity-40' : ''}`}
      >
        {isEmpty ? EMPTY_NUMBER : formatCardNumber(number)}
      </div>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-xs uppercase tracking-wider opacity-70">Titular</div>
          <div data-testid="card-visual-name" className="text-[13px] font-bold">
            {name || 'NOMBRE APELLIDO'}
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs uppercase tracking-wider opacity-70">Vence</div>
          <div data-testid="card-visual-expiry" className="text-[13px] font-bold">
            {expiry || 'MM/AA'}
          </div>
        </div>
      </div>
    </div>
  );
}
