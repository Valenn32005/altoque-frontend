import type { ComponentType } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  CalendarClock,
  Plus,
  Receipt,
  Search,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import {
  CLIENT_PAYMENTS_PATH,
  DISPONIBILIDAD_PATH,
  IDENTITY_VERIFICATION_PATH,
  PROFESSIONAL_SETTLEMENTS_PATH,
  PROFESSIONAL_BANK_ACCOUNT_PATH,
} from '../../constants/routes';

interface QuickAction {
  readonly to: string;
  readonly label: string;
  readonly description: string;
  readonly icon: ComponentType<{ size?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;
}

const CLIENT_ACTIONS: readonly QuickAction[] = [
  {
    to: '/solicitudes/nueva',
    label: 'Publicar una solicitud',
    description: 'Contá qué necesitás y recibí cotizaciones.',
    icon: Plus,
  },
  {
    to: '/buscar',
    label: 'Buscar profesionales',
    description: 'Explorá perfiles por oficio, zona y costo.',
    icon: Search,
  },
  {
    to: CLIENT_PAYMENTS_PATH,
    label: 'Mis pagos',
    description: 'Consultá tus pagos y comprobantes.',
    icon: Receipt,
  },
];

const PROFESSIONAL_ACTIONS: readonly QuickAction[] = [
  {
    to: IDENTITY_VERIFICATION_PATH,
    label: 'Verificar identidad',
    description: 'Validá tu DNI y sumá la distinción a tu perfil.',
    icon: ShieldCheck,
  },
  {
    to: PROFESSIONAL_BANK_ACCOUNT_PATH,
    label: 'Mi cuenta bancaria',
    description: 'Vinculá o modificá dónde recibís tus cobros.',
    icon: Landmark,
  },
  {
    to: DISPONIBILIDAD_PATH,
    label: 'Mi disponibilidad',
    description: 'Activá los trabajos urgentes y tu agenda.',
    icon: CalendarClock,
  },
  {
    to: PROFESSIONAL_SETTLEMENTS_PATH,
    label: 'Mis liquidaciones',
    description: 'Revisá tus cobros y tu cuenta bancaria.',
    icon: Wallet,
  },
];

export interface DashboardQuickActionsProps {
  readonly isProfessional: boolean;
}

/** Accesos rápidos del dashboard: los caminos más usados de cada rol, siempre a la vista. */
export function DashboardQuickActions({ isProfessional }: DashboardQuickActionsProps) {
  const actions = isProfessional ? PROFESSIONAL_ACTIONS : CLIENT_ACTIONS;
  const accent = isProfessional
    ? 'bg-brand-blue-tint text-brand-blue group-hover:bg-brand-blue group-hover:text-white'
    : 'bg-brand-green-tint text-brand-green group-hover:bg-brand-green group-hover:text-white';

  return (
    <section aria-labelledby="quick-actions-title">
      <h2 id="quick-actions-title" className="mb-3 h-7 font-heading text-lg font-bold leading-7 text-brand-ink">
        Accesos rápidos
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
        {actions.map(({ to, label, description, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group flex items-start gap-3 rounded-card border border-brand-line bg-white p-4 shadow-sm transition hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
          >
            <span
              className={`flex h-10 w-10 flex-none items-center justify-center rounded-card transition ${accent}`}
            >
              <Icon size={20} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-bold text-brand-ink">{label}</span>
              <span className="mt-0.5 block text-xs text-brand-muted">{description}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
