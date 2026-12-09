'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { loginSuccess, logout } from '../redux/features/authSlice';
import { getAuthFromDB } from '../services/authDB';
import { cartService } from '../services/cart/cartService';
import { currentToken, endSession, tokenLive } from '../services/session';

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
    const checkAuthentication = async () => {
      try {
        // A sign-in that has ended isn't restored: the buyer signs in again.
        const stored = currentToken();
        if (stored && !tokenLive(stored)) {
          await endSession();
          dispatch(logout());
          return;
        }
        // Guest cart lines left on the device (a sign-in that couldn't send
        // them) join the account cart now.
        if (stored) cartService.mergeGuestCart(stored).catch(() => {});
        // Try IndexedDB first
        const { token, user } = await getAuthFromDB();
        if (user && token) {
          dispatch(loginSuccess(user));
        } else {
          // Fallback to localStorage
          const storedUser = typeof window !== 'undefined' ? localStorage.getItem('geniezy_user') : null;
          const storedToken = typeof window !== 'undefined' ? localStorage.getItem('geniezy_token') : null;
          if (storedUser && storedToken) {
            const user = JSON.parse(storedUser);
            dispatch(loginSuccess(user));
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        if (typeof window !== 'undefined') {
          localStorage.removeItem('geniezy_user');
          localStorage.removeItem('geniezy_token');
        }
        dispatch(logout());
      } finally {
        setLoading(false);
      }
    };

    checkAuthentication();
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