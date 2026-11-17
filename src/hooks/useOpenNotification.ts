import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AppNotification } from '../types/notification';
import { notificationAction, notificationDestination, notificationTargetRole } from '../utils/notifications';
import { useAuth } from './useAuth';

/**
 * Abre el destino de una notificación. Si pertenece al otro perfil de una cuenta con ambos,
 * primero cambia de perfil (si no, la ruta del otro rol redirige y la notificación "no abre").
 */
export function useOpenNotification() {
  const { user, switchRole } = useAuth();
  const navigate = useNavigate();

  /** Perfil al que hay que pasar para abrir la notificación, o `null` si ya se está en el correcto. */
  const roleToSwitchTo = useCallback(
    (notification: AppNotification) => {
      const target = notificationTargetRole(notification);
      if (target === null || user?.role === undefined || user.role === target) return null;
      return user.roles?.includes(target) ? target : null;
    },
    [user?.role, user?.roles],
  );

  const goTo = useCallback(
    async (notification: AppNotification, to: string | null) => {
      const target = roleToSwitchTo(notification);
      if (target !== null) {
        await switchRole(target, to ? { redirectTo: to } : undefined);
        return;
      }
      if (to) navigate(to);
    },
    [navigate, roleToSwitchTo, switchRole],
  );

  const openNotification = useCallback(
    (notification: AppNotification) => {
      const role = roleToSwitchTo(notification) ?? user?.role;
      return goTo(notification, notificationDestination(notification, role));
    },
    [goTo, roleToSwitchTo, user?.role],
  );

  const runNotificationAction = useCallback(
    (notification: AppNotification, to: string) => goTo(notification, to),
    [goTo],
  );

  /** La acción propia de la notificación (p. ej. "Presentar pruebas"), calculada para el perfil que corresponde. */
  const actionFor = useCallback(
    (notification: AppNotification) =>
      notificationAction(notification, roleToSwitchTo(notification) ?? user?.role),
    [roleToSwitchTo, user?.role],
  );

  return { openNotification, runNotificationAction, actionFor };
}
