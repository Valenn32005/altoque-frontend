import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GestureChallengeCard } from './GestureChallengeCard';

describe('GestureChallengeCard', () => {
  it('muestra emoji, etiqueta e instrucción del backend con temporizador', () => {
    render(
      <GestureChallengeCard
        gestureEmoji="✌️"
        gestureLabel="Señal de victoria"
        secondsRemaining={125}
        expired={false}
        onRegenerate={vi.fn()}
      />
    );
    expect(screen.getByText('✌️')).toBeInTheDocument();
    expect(screen.getByText('Señal de victoria')).toBeInTheDocument();
    expect(
      screen.getByText('Imitá este gesto en tu selfie')
    ).toBeInTheDocument();
    expect(screen.getByRole('timer')).toHaveTextContent('Vence en 2:05');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('al vencer anuncia el estado y permite regenerar', async () => {
    const onRegenerate = vi.fn();
    render(
      <GestureChallengeCard
        gestureEmoji="👍"
        gestureLabel="Pulgar arriba"
        secondsRemaining={0}
        expired
        onRegenerate={onRegenerate}
      />
    );
    expect(screen.getByRole('status')).toHaveTextContent('El gesto venció');
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole('button', { name: /Generar nuevo gesto/ })
    );
    expect(onRegenerate).toHaveBeenCalledTimes(1);
  });

  it('sin gesto ofrece generarlo', () => {
    render(
      <GestureChallengeCard
        gestureEmoji={null}
        gestureLabel={null}
        secondsRemaining={null}
        expired={false}
        onRegenerate={vi.fn()}
      />
    );
    expect(
      screen.getByRole('button', { name: /Generar gesto/ })
    ).toBeInTheDocument();
  });

  it.each(['THUMBS_UP', 'VICTORY', 'OPEN_PALM', 'POINTING_UP', 'CLOSED_FIST'] as const)(
    'con código %s muestra la ilustración en lugar del emoji',
    (code) => {
      render(
        <GestureChallengeCard
          gestureCode={code}
          gestureEmoji="👍"
          gestureLabel="Gesto"
          secondsRemaining={60}
          expired={false}
          onRegenerate={vi.fn()}
        />,
      );
      expect(screen.getByTestId('gesture-illustration')).toHaveAttribute('data-gesture', code);
      expect(screen.queryByText('👍')).not.toBeInTheDocument();
    },
  );
});
