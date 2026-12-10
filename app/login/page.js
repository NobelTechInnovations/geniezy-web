'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import Logo from '../components/brand/Logo';
import { useDispatch, useSelector } from 'react-redux';
import { useRouter, useSearchParams } from 'next/navigation';
import api from '../redux/services/apiService';
import { loginStart, loginSuccess, loginFailure } from '../redux/features/authSlice';
import { saveAuthToDB } from '../services/authDB';
import { getAnonymousId, clearAnonymousId } from '../services/browsingHistory/anonymousId';
import { openDB } from '../services/indexedDB';
import { cartService } from '../services/cart/cartService';

const TOKEN_KEY = 'geniezy_token';
const USER_KEY = 'geniezy_user';
const EXPIRY_KEY = 'geniezy_token_expiry';

async function saveAuth(token, user) {
  await saveAuthToDB(token, user);
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
  localStorage.setItem(EXPIRY_KEY, Date.now() + 30 * 24 * 60 * 60 * 1000);
  document.cookie = 'isLoggedIn=true; path=/; max-age=2592000';
  document.cookie = `token=${token}; path=/; max-age=2592000`;
}

async function saveAnonIdMap(anonId, userId) {
  if (!anonId || !userId) return;
  const db = await openDB();
  const tx = db.transaction('auth', 'readwrite');
  const store = tx.objectStore('auth');
  store.put({ key: 'anonIdMap', value: { anonId, userId } });
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e);
  });
}

function LoginForm() {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [showOtpInput, setShowOtpInput] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showProfileForm, setShowProfileForm] = useState(false);
  const [profile, setProfile] = useState({ name: '', email: '' });
  const [token, setToken] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useSelector((state) => state.auth);

  // Where to go after login — ?redirect=/some/path or home
  const wanted = searchParams.get('redirect') || '/';
  // Only paths on this site: never //host or https://… (open redirect).
  const redirectTo = wanted.startsWith('/') && !wanted.startsWith('//') && !wanted.startsWith('/\\') ? wanted : '/';
  const [resendIn, setResendIn] = useState(0);
  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(redirectTo);
    }
  }, [isAuthenticated, router, redirectTo]);

  const goAfterLogin = () => router.replace(redirectTo);

  // Signed in (a returning buyer, or a new one who just gave their name): the
  // cart they filled as a guest joins their account cart before any page
  // reads it, then back to where they were going (checkout, an order, …).
  const finishSignIn = async (tk, customer, anonId) => {
    await saveAuth(tk, customer);
    await saveAnonIdMap(anonId, customer.phone);
    try {
      await cartService.mergeGuestCart(tk);
    } catch {
      // Kept on this device; the next visit tries again (AuthProvider).
    }
    dispatch(loginSuccess(customer));
    clearAnonymousId();
    goAfterLogin();
  };

  // ── OTP request ──────────────────────────────────────────────────────
  const handlePhoneSubmit = async (e) => {
    e?.preventDefault?.();
    if (!/^[6-9][0-9]{9}$/.test(phoneNumber)) {
      setError('Enter your 10-digit mobile number.');
      return;
    }
    setError('');
    setLoading(true);
    dispatch(loginStart());
    try {
      const response = await api.post('/v1/shop/auth/request-otp', { phone: phoneNumber });
      if (response.data.success) {
        setShowOtpInput(true);
        setResendIn(30);
        setDevOtpHint(response.data.data?.otp || '');
      } else {
        setError(response.data.message || 'Failed to send OTP');
        dispatch(loginFailure(response.data.message));
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send OTP';
      setError(msg);
      dispatch(loginFailure(msg));
    } finally {
      setLoading(false);
    }
  };

  // ── OTP verify ───────────────────────────────────────────────────────
  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    dispatch(loginStart());
    try {
      const anonId = getAnonymousId();
      const response = await api.post('/v1/shop/auth/verify-otp', { phone: phoneNumber, otp, anonId });
      if (response.data.success) {
        const { token: tk, customer } = response.data.data;
        setToken(tk);
        if (!customer.name) {
          setShowProfileForm(true);
        } else {
          await finishSignIn(tk, customer, anonId);
        }
      } else {
        setError(response.data.message || 'Invalid OTP');
        dispatch(loginFailure(response.data.message));
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid OTP';
      setError(msg);
      dispatch(loginFailure(msg));
    } finally {
      setLoading(false);
    }
  };

  // ── Profile complete (new user) ───────────────────────────────────────
  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await api.put('/v1/shop/auth/update-profile', profile, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data.success) {
        const updatedUser = { ...response.data.data.customer, ...profile };
        await finishSignIn(token, updatedUser, getAnonymousId());
      } else {
        setError(response.data.message || 'Failed to update profile');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link href="/" aria-label="Oykloom home" className="inline-flex justify-center"><Logo className="h-9 w-auto" /></Link>
          <p className="text-sm text-gray-500 mt-1">Shop smarter, deliver faster</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-6 py-7">
          {!showProfileForm ? (
            <>
              <h1 className="text-lg font-bold text-gray-900 mb-1">{showOtpInput ? 'Enter the code' : 'Sign in or create account'}</h1>
              <p className="text-sm text-gray-600 mb-5">{showOtpInput ? 'We sent a 6-digit code by SMS.' : 'One number for shopping, orders and returns. New here? We create your account.'}</p>

              {error && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">
                  {error}
                </div>
              )}

              {!showOtpInput ? (
                <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-3" noValidate>
                  <label htmlFor="login-phone" className="text-sm font-medium text-gray-800">Mobile number</label>
                  <div className="flex items-center border border-gray-300 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-brand/30 focus-within:border-brand transition-all">
                    <span className="px-3 text-sm text-gray-500 shrink-0 border-r border-gray-200 py-3">+91</span>
                    <input
                      id="login-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      maxLength={10}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="flex-1 px-3 py-3 text-base outline-none bg-transparent"
                      placeholder="10-digit mobile number"
                      required
                      aria-invalid={!!error}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Sending OTP…' : 'Continue'}
                  </button>
                  <p className="text-xs text-center text-gray-500">
                    By continuing you agree to our{' '}
                    <Link href="/policies/terms" className="font-medium text-brand hover:underline">Terms of use</Link>
                    {' '}and{' '}
                    <Link href="/policies/privacy" className="font-medium text-brand hover:underline">Privacy policy</Link>.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleOtpSubmit} className="flex flex-col gap-3">
                  {devOtpHint && (
                    <p className="text-xs text-center bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-lg px-3 py-2">
                      Dev mode — OTP: <strong>{devOtpHint}</strong>
                    </p>
                  )}
                  <p className="text-sm text-gray-600">Sent to <strong>+91 {phoneNumber}</strong></p>
                  <label htmlFor="login-otp" className="text-sm font-medium text-gray-800">6-digit code</label>
                  <input
                    id="login-otp"
                    type="text"
                    autoComplete="one-time-code"
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-brand/30 focus:border-brand outline-none tracking-[0.3em] font-mono text-center"
                    placeholder="Enter 6-digit OTP"
                    required
                    pattern="[0-9]{6}"
                    maxLength="6"
                    inputMode="numeric"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm transition-colors disabled:opacity-60"
                  >
                    {loading ? 'Verifying…' : 'Verify and continue'}
                  </button>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => { setShowOtpInput(false); setOtp(''); setError(''); }}
                      className="min-h-11 text-sm text-gray-600 hover:text-brand transition-colors"
                    >
                      Change number
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePhoneSubmit()}
                      disabled={resendIn > 0 || loading}
                      className="min-h-11 text-sm font-medium text-brand hover:underline disabled:text-gray-400 disabled:no-underline"
                    >
                      {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                    </button>
                  </div>
                </form>
              )}

              <p className="text-xs text-center text-gray-500 mt-5 leading-relaxed">
                <Link href="/help" className="underline hover:text-brand">Need help signing in?</Link>
              </p>
            </>
          ) : (
            <>
              <h1 className="text-lg font-bold text-gray-900 mb-1">Welcome to Oykloom</h1>
              <p className="text-sm text-gray-600 mb-5">Tell us your name for deliveries. Email is optional, for order updates.</p>

              {error && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">
                  {error}
                </div>
              )}

              <form onSubmit={handleProfileSubmit} className="flex flex-col gap-3">
                <label htmlFor="profile-name" className="text-sm font-medium text-gray-800">Full name</label>
                <input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  placeholder="e.g. Priya Sharma"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-brand/30 focus:border-brand outline-none"
                  value={profile.name}
                  onChange={e => setProfile({ ...profile, name: e.target.value })}
                  required
                />
                <label htmlFor="profile-email" className="text-sm font-medium text-gray-800">Email <span className="font-normal text-gray-500">(optional)</span></label>
                <input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-brand/30 focus:border-brand outline-none"
                  value={profile.email}
                  onChange={e => setProfile({ ...profile, email: e.target.value })}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-brand hover:bg-brand-dark text-white font-semibold text-sm transition-colors disabled:opacity-60"
                >
                  {loading ? 'Saving…' : 'Save and continue'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// useSearchParams needs Suspense in the App Router
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 flex items-center justify-center"><p className="text-gray-400 text-sm">Loading…</p></div>}>
      <LoginForm />
    </Suspense>
  );
}
