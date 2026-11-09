import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PROFESSIONAL_NOTIFICATION_CATEGORIES } from '../../utils/notificationUtils';
import { NotificationCategoryPills } from './NotificationCategoryPills';

describe('NotificationCategoryPills (US 27)', () => {
  it('renderiza las pestañas de profesional correctamente', () => {
    const handleSelect = vi.fn();
    const counts = {
      ALL: 2,
      MESSAGES: 0,
      QUOTES: 1,
      REQUEST_STATUS: 1,
      PAYMENTS: 0,
    };

    render(
      <NotificationCategoryPills
        selectedCategory="ALL"
        onSelectCategory={handleSelect}
        categoryCounts={counts}
        categories={PROFESSIONAL_NOTIFICATION_CATEGORIES}
      />,
    );

    expect(screen.getByTestId('notification-tab-ALL')).toBeInTheDocument();
    expect(screen.getByTestId('notification-tab-QUOTES')).toBeInTheDocument();
    expect(screen.getByTestId('notification-tab-REQUEST_STATUS')).toBeInTheDocument();
    expect(screen.getByTestId('notification-tab-PAYMENTS')).toBeInTheDocument();
    expect(screen.queryByTestId('notification-tab-MESSAGES')).not.toBeInTheDocument();

    expect(screen.getByTestId('notification-badge-ALL')).toHaveTextContent('2');
    expect(screen.getByTestId('notification-badge-QUOTES')).toHaveTextContent('1');
    expect(screen.getByTestId('notification-badge-REQUEST_STATUS')).toHaveTextContent('1');
    expect(screen.queryByTestId('notification-badge-PAYMENTS')).not.toBeInTheDocument();
  });

  it('llama a onSelectCategory al pulsar un tab', async () => {
    const handleSelect = vi.fn();
    render(
      <NotificationCategoryPills
        selectedCategory="ALL"
        onSelectCategory={handleSelect}
        categoryCounts={{ ALL: 0, MESSAGES: 0, QUOTES: 0, REQUEST_STATUS: 0, PAYMENTS: 0 }}
        categories={PROFESSIONAL_NOTIFICATION_CATEGORIES}
      />,
    );

    await userEvent.click(screen.getByTestId('notification-tab-QUOTES'));
    expect(handleSelect).toHaveBeenCalledWith('QUOTES');
  });
});
