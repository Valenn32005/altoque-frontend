import { Wrench } from 'lucide-react';
import type { Specialty } from '../../types/professional';

export interface SpecialtiesListProps {
  specialties: readonly Specialty[];
}

export function SpecialtiesList({ specialties }: SpecialtiesListProps) {
  const groups = new Map<string, Specialty[]>();

  specialties.forEach((specialty) => {
    const current = groups.get(specialty.tradeName) ?? [];
    current.push(specialty);
    groups.set(specialty.tradeName, current);
  });

  return (
    <section className="rounded-card border border-brand-line bg-white p-6 shadow-sm">
      <h2 className="font-heading text-lg font-bold text-brand-ink">Especialidades</h2>

      {specialties.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">Sin especialidades registradas.</p>
      ) : (
        <div className="mt-4 space-y-5">
          {Array.from(groups.entries()).map(([tradeName, items]) => (
            <div key={tradeName}>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-brand-blue">
                <Wrench className="h-4 w-4" aria-hidden="true" />
                {tradeName}
              </h3>
              <ul className="mt-2 space-y-2">
                {items.map((specialty) => (
                  <li
                    key={specialty.id}
                    className="rounded-card bg-brand-ice px-3 py-2 text-sm text-brand-ink"
                  >
                    {specialty.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
