import { describe, expect, it } from 'vitest';
import type { ServiceRequestStatus } from '../types/solicitud';
import {
  NON_CANCELABLE_STATUSES,
  NON_EDITABLE_STATUSES,
  STATUS_BADGE_STYLES,
  STATUS_LABELS,
  isCancelableStatus,
  isEditableStatus,
  nonCancelableReason,
  nonEditableReason,
} from './solicitudStatus';

const ALL_STATUSES: readonly ServiceRequestStatus[] = [
  'OPEN',
  'IN_QUOTATION',
  'HIRED',
  'COMPLETED',
  'CANCELLED',
  'CLOSED',
];

describe('solicitudStatus (US 13: estado CLOSED)', () => {
  it('una solicitud CLOSED no es editable ni cancelable', () => {
    expect(isEditableStatus('CLOSED')).toBe(false);
    expect(isCancelableStatus('CLOSED')).toBe(false);
    expect(NON_EDITABLE_STATUSES).toContain('CLOSED');
    expect(NON_CANCELABLE_STATUSES).toContain('CLOSED');
  });

  it('solo OPEN e IN_QUOTATION siguen admitiendo editar y cancelar', () => {
    const editable = ALL_STATUSES.filter(isEditableStatus);
    const cancelable = ALL_STATUSES.filter(isCancelableStatus);

    expect(editable).toEqual(['OPEN', 'IN_QUOTATION']);
    expect(cancelable).toEqual(['OPEN', 'IN_QUOTATION']);
  });

  it('explica el motivo del bloqueo de CLOSED sin atribuirle otro estado', () => {
    expect(nonEditableReason('CLOSED')).toBe('Esta solicitud está cerrada y no puede editarse.');
    expect(nonCancelableReason('CLOSED')).toBe(
      'No puede cancelarse: la solicitud ya fue completada y cerrada.',
    );
  });

  it('mantiene los motivos de los estados existentes', () => {
    expect(nonEditableReason('CANCELLED')).toBe('Esta solicitud está cancelada y no puede editarse.');
    expect(nonEditableReason('COMPLETED')).toBe('Esta solicitud ya fue completada y no puede editarse.');
    expect(nonCancelableReason('CANCELLED')).toBe('No puede cancelarse: la solicitud ya está cancelada.');
    expect(nonCancelableReason('COMPLETED')).toBe('No puede cancelarse: la solicitud ya fue completada.');
  });

  it('etiqueta CLOSED como "Cerrado" y conserva las etiquetas actuales', () => {
    expect(STATUS_LABELS.CLOSED).toBe('Cerrado');
    expect(STATUS_LABELS.HIRED).toBe('Con cotización aceptada');
    expect(STATUS_LABELS.COMPLETED).toBe('Completada');
  });

  it('usa el estilo neutro slate para CLOSED y define estilo para todos los estados', () => {
    expect(STATUS_BADGE_STYLES.CLOSED).toBe('bg-slate-200 text-slate-700');
    for (const status of ALL_STATUSES) {
      expect(STATUS_BADGE_STYLES[status]).toBeTruthy();
      expect(STATUS_LABELS[status]).toBeTruthy();
    }
  });
});
