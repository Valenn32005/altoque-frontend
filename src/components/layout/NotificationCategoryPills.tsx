import type { NotificationCategory } from '../../types/notification';
import { FilterChip } from '../ui/FilterChip';
import {
  NOTIFICATION_CATEGORIES,
  type CategoryTabConfig,
} from '../../utils/notificationUtils';

interface NotificationCategoryPillsProps {
  selectedCategory: NotificationCategory;
  onSelectCategory: (category: NotificationCategory) => void;
  categoryCounts: Record<NotificationCategory, number>;
  categories?: readonly CategoryTabConfig[];
  /** Color según el rol: verde (cliente, por defecto) o azul (profesional). */
  tone?: 'blue' | 'green';
}

export function NotificationCategoryPills({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  categories = NOTIFICATION_CATEGORIES,
  tone = 'green',
}: NotificationCategoryPillsProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto px-4 py-2.5 scrollbar-none">
      {categories.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const unread = categoryCounts[cat.id] ?? 0;

        return (
          <FilterChip
            key={cat.id}
            data-testid={`notification-tab-${cat.id}`}
            active={isSelected}
            tone={tone}
            count={unread}
            countTestId={`notification-badge-${cat.id}`}
            onClick={() => onSelectCategory(cat.id)}
          >
            <span>{cat.label}</span>
          </FilterChip>
        );
      })}
    </div>
  );
}
