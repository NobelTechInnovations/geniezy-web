'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { loginSuccess, logout } from '../redux/features/authSlice';
import { cartService } from '../services/cart/cartService';
import { restoreSession } from '../services/session';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export default function AuthProvider({ children }) {
  const [loading, setLoading] = useState(true);
  const dispatch = useDispatch();

  // The API said this device's sign-in ended (api interceptor): show it at once.
  useEffect(() => {
    const ended = () => dispatch(logout());
    window.addEventListener('authEnded', ended);
    return () => window.removeEventListener('authEnded', ended);
  }, [dispatch]);

  useEffect(() => {
    restoreSession()
      .then((me) => {
        if (!me) return;
        dispatch(loginSuccess(me));
        // Guest cart lines left on the device (a sign-in that couldn't send them) join the account cart now.
        cartService.mergeGuestCart().catch(() => {});
      })
      .finally(() => setLoading(false));
  }, [dispatch]);

  const authContextValue = {
    loading,
  };

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
} 