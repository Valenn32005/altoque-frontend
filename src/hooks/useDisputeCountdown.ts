import { useState, useEffect } from 'react';

export interface DisputeCountdown {
  hours: string;
  minutes: string;
  seconds: string;
  isExpired: boolean;
  totalSecondsRemaining: number;
}

function emptyCountdown(): DisputeCountdown {
  return {
    hours: '00',
    minutes: '00',
    seconds: '00',
    isExpired: true,
    totalSecondsRemaining: 0,
  };
}

function calculateRemaining(deadlineAt: string | null | undefined): DisputeCountdown {
  if (!deadlineAt) {
    return emptyCountdown();
  }

  const targetTime = new Date(deadlineAt).getTime();
  const diff = targetTime - Date.now();

  if (isNaN(diff) || diff <= 0) {
    return emptyCountdown();
  }

  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    hours: hours.toString().padStart(2, '0'),
    minutes: minutes.toString().padStart(2, '0'),
    seconds: seconds.toString().padStart(2, '0'),
    isExpired: false,
    totalSecondsRemaining: totalSeconds,
  };
}

/**
 * Cronómetro regresivo del plazo de respuesta (72 h desde la apertura).
 * El valor se calcula en cada render a partir de `deadlineAt`, por lo que un
 * cambio de fecha no muestra durante un instante un estado vencido anterior.
 */
export function useDisputeCountdown(deadlineAt: string | null | undefined): DisputeCountdown {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!deadlineAt) {
      return;
    }

    const targetTime = new Date(deadlineAt).getTime();
    if (isNaN(targetTime) || targetTime <= Date.now()) {
      return;
    }

    const interval = setInterval(() => {
      setTick((tick) => tick + 1);
      if (Date.now() >= targetTime) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [deadlineAt]);

  return calculateRemaining(deadlineAt);
}
