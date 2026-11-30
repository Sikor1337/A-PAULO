import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import BackendWakeupPopup from './BackendWakeupPopup';
import { authService } from '@/services/authService';
import { useAuthStore } from '@/stores/authStore';

const SessionProfileSync = () => {
  const { isAuthenticated, updateUser } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    authService.getUserProfile()
      .then((profile) => {
        if (!active) return;
        updateUser({
          id: profile.id,
          email: profile.email,
          first_name: profile.first_name || '',
          last_name: profile.last_name || '',
          status: profile.status,
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [isAuthenticated, updateUser]);

  return null;
};

const AppLayout = () => (
  <>
    <SessionProfileSync />
    <BackendWakeupPopup />
    <Outlet />
  </>
);


export default AppLayout;
