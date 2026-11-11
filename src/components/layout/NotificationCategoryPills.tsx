import type { NotificationCategory } from '../../types/notification';
import {
  NOTIFICATION_CATEGORIES,
  type CategoryTabConfig,
} from '../../utils/notificationUtils';

interface NotificationCategoryPillsProps {
  selectedCategory: NotificationCategory;
  onSelectCategory: (category: NotificationCategory) => void;
  categoryCounts: Record<NotificationCategory, number>;
  categories?: readonly CategoryTabConfig[];
}

export function NotificationCategoryPills({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  categories = NOTIFICATION_CATEGORIES,
}: NotificationCategoryPillsProps) {
  return (
    <div className="flex items-center gap-1.5 overflow-x-auto px-4 py-2.5 scrollbar-none border-b border-brand-line">
      {categories.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const unread = categoryCounts[cat.id] ?? 0;

        return (
          <button
            key={cat.id}
            type="button"
            data-testid={`notification-tab-${cat.id}`}
            onClick={() => onSelectCategory(cat.id)}
            className={`flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
              isSelected
                ? 'border border-brand-green bg-brand-green-tint text-brand-green'
                : 'border border-transparent bg-brand-ice text-brand-muted hover:bg-brand-line'
            }`}
          >
            <span>{cat.label}</span>
            {unread > 0 && (
              <span
                data-testid={`notification-badge-${cat.id}`}
                className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-red px-1 text-xs font-bold text-white"
              >
                {unread}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
