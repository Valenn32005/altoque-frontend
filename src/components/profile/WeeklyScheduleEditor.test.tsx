import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ScheduleSlot } from '../../types/schedule';
import {
  isScheduleValid,
  validateScheduleSlots,
  WeeklyScheduleEditor,
} from './WeeklyScheduleEditor';

function slot(
  dayOfWeek: ScheduleSlot['dayOfWeek'],
  startTime: string,
  endTime: string,
): ScheduleSlot {
  return { dayOfWeek, startTime, endTime };
}

describe('WeeklyScheduleEditor', () => {
  it('muestra el toggle 24/7 activo cuando no hay franjas', () => {
    render(<WeeklyScheduleEditor value={[]} onChange={vi.fn()} />);

    expect(
      screen.getByRole('switch', {
        name: 'Disponibilidad 24/7 (sin restricciones)',
      }),
    ).toBeChecked();
    expect(
      screen.getByText(
        'Tu agenda está vacía: se interpreta como disponibilidad total (24/7).',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText('Agregar franja horaria')).not.toBeInTheDocument();
  });

  it('al desactivar 24/7 propone una franja inicial', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<WeeklyScheduleEditor value={[]} onChange={onChange} />);

    await user.click(
      screen.getByRole('switch', {
        name: 'Disponibilidad 24/7 (sin restricciones)',
      }),
    );

    expect(onChange).toHaveBeenCalledWith([
      { dayOfWeek: 'MONDAY', startTime: '08:00', endTime: '17:00' },
    ]);
  });

  it('renderiza inputs de hora y actualiza una franja', () => {
    const onChange = vi.fn();
    const slots = [slot('MONDAY', '08:00', '12:00')];

    render(<WeeklyScheduleEditor value={slots} onChange={onChange} />);

    expect(screen.getByLabelText('Hora de inicio')).toHaveValue('08:00');
    expect(screen.getByLabelText('Hora de fin')).toHaveValue('12:00');

    fireEvent.change(screen.getByLabelText('Hora de fin'), {
      target: { value: '13:00' },
    });

    expect(onChange).toHaveBeenCalledWith([
      { dayOfWeek: 'MONDAY', startTime: '08:00', endTime: '13:00' },
    ]);
  });

  it('permite agregar y quitar franjas', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const slots = [slot('MONDAY', '08:00', '12:00')];

    const { rerender } = render(
      <WeeklyScheduleEditor value={slots} onChange={onChange} />,
    );

    await user.click(screen.getByRole('button', { name: 'Agregar franja horaria' }));
    expect(onChange).toHaveBeenCalledWith([
      slot('MONDAY', '08:00', '12:00'),
      slot('MONDAY', '08:00', '17:00'),
    ]);

    onChange.mockClear();
    rerender(<WeeklyScheduleEditor value={slots} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: 'Quitar franja 1' }));
    expect(onChange).toHaveBeenCalledWith([]);
  });

  it('señala una franja invertida', () => {
    render(
      <WeeklyScheduleEditor
        value={[slot('MONDAY', '15:00', '14:00')]}
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getByText('La hora de inicio debe ser anterior a la hora de fin.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Hora de inicio')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('señala franjas superpuestas del mismo día', () => {
    render(
      <WeeklyScheduleEditor
        value={[
          slot('MONDAY', '09:00', '13:00'),
          slot('MONDAY', '12:00', '16:00'),
        ]}
        onChange={vi.fn()}
      />,
    );

    expect(
      screen.getAllByText(
        'Existen franjas horarias superpuestas para el día especificado.',
      ),
    ).toHaveLength(2);
  });

  it('acepta franjas contiguas sin superposición', () => {
    const slots = [
      slot('MONDAY', '08:00', '12:00'),
      slot('MONDAY', '12:00', '16:00'),
      slot('TUESDAY', '08:00', '12:00'),
    ];

    expect(validateScheduleSlots(slots)).toEqual([]);
    expect(isScheduleValid(slots)).toBe(true);

    render(<WeeklyScheduleEditor value={slots} onChange={vi.fn()} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('marca errores de horarios incompletos o inválidos', () => {
    expect(
      validateScheduleSlots([slot('MONDAY', '', '12:00')]),
    ).toEqual([{ index: 0, message: 'Completá la hora de inicio y de fin.' }]);

    expect(
      validateScheduleSlots([slot('MONDAY', '25:00', '26:00')]),
    ).toEqual([
      { index: 0, message: 'Ingresá un horario válido en formato HH:mm.' },
    ]);
  });

  it('respeta el estado deshabilitado', () => {
    render(
      <WeeklyScheduleEditor
        value={[slot('MONDAY', '08:00', '12:00')]}
        onChange={vi.fn()}
        disabled
      />,
    );

    expect(screen.getByLabelText('Hora de inicio')).toBeDisabled();
    expect(screen.getByLabelText('Hora de fin')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Quitar franja 1' })).toBeDisabled();
  });
});
