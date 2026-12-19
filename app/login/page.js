'use client';

import { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import Logo from '../components/brand/Logo';
import { useDispatch, useSelector } from 'react-redux';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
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

// "Continue with Google": the ticket and where to go after, kept in this tab while Google asks.
const GOOGLE_KEY = 'oy.google';

const GoogleMark = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
    <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z" />
  </svg>
);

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
  const [googleOn, setGoogleOn] = useState(false);
  // A Google account seen for the first time: linked to the number below once its code is right.
  const [google, setGoogle] = useState(null);
  const pathname = usePathname();

  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useSelector((state) => state.auth);

  // Where to go after login — ?redirect=/some/path or home
  const backFromGoogle = pathname === '/auth/google';
  const wanted = (backFromGoogle ? null : searchParams.get('redirect')) || '/';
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

  const goAfterLogin = (to = redirectTo) => router.replace(to);

  useEffect(() => {
    let here = true;
    api
      .get('/v1/shop/auth/google/config')
      .then((r) => here && setGoogleOn(r.data?.data?.enabled === true))
      .catch(() => {});
    return () => {
      here = false;
    };
  }, []);

  const startGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const r = await api.post('/v1/shop/auth/google/start', { target: 'web' });
      const { url, ticket } = r.data.data;
      sessionStorage.setItem(GOOGLE_KEY, JSON.stringify({ ticket, redirectTo }));
      window.location.assign(url);
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in isn’t available right now. Use your mobile number.');
      setLoading(false);
    }
  };

  // Back from Google on /auth/google?code=…: signed in, or asked for the number once.
  useEffect(() => {
    if (!backFromGoogle) return;
    const code = searchParams.get('code');
    let saved = {};
    try {
      saved = JSON.parse(sessionStorage.getItem(GOOGLE_KEY) || '{}');
    } catch {
      saved = {};
    }
    sessionStorage.removeItem(GOOGLE_KEY);
    const after = typeof saved.redirectTo === 'string' && saved.redirectTo.startsWith('/') && !saved.redirectTo.startsWith('//') ? saved.redirectTo : '/';
    if (!code || !saved.ticket) {
      setError(searchParams.get('error') || 'Google sign-in didn’t complete. Please try again.');
      window.history.replaceState(null, '', '/login');
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const r = await api.post('/v1/shop/auth/google/finish', { code, ticket: saved.ticket });
        const d = r.data.data;
        if (d.token) {
          await saveAuth(d.token, d.customer);
          await saveAnonIdMap(getAnonymousId(), d.customer.phone);
          try {
            await cartService.mergeGuestCart(d.token);
          } catch {
            // Kept on this device; the next visit tries again (AuthProvider).
          }
          dispatch(loginSuccess(d.customer));
          clearAnonymousId();
          goAfterLogin(after);
          return;
        }
        setGoogle({ link: d.link, email: d.email, name: d.name, after });
        window.history.replaceState(null, '', '/login');
      } catch (err) {
        setError(err.response?.data?.message || 'Google sign-in didn’t work. Please try again.');
        window.history.replaceState(null, '', '/login');
      } finally {
        setLoading(false);
      }
    })();
    // Once, on the page Google sent back to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    goAfterLogin(google?.after || redirectTo);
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
        setDevOtpHint(process.env.NODE_ENV === 'production' ? '' : response.data.data?.otp || ''); // local test servers only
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
      const response = await api.post('/v1/shop/auth/verify-otp', { phone: phoneNumber, otp, anonId, ...(google ? { google: google.link } : {}) });
      if (response.data.success) {
        const { token: tk, customer } = response.data.data;
        setToken(tk);
        if (!customer.name) {
          setProfile((p) => ({ name: p.name || google?.name || '', email: p.email || google?.email || '' }));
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
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="mb-6 text-center">
          <Link href="/" aria-label="Oykloom home" className="inline-flex justify-center"><Logo className="h-14 w-auto" /></Link>
          
        </div>

        <div className="card px-6 py-7">
          {!showProfileForm ? (
            <>
              <h1 className="mb-1 text-lg font-semibold text-gray-900">{showOtpInput ? 'Enter the code' : google ? 'Add your mobile number' : 'Sign in or create account'}</h1>
              <p className="text-sm text-gray-600 mb-5">
                {showOtpInput
                  ? 'We sent a 6-digit code to your phone by WhatsApp or SMS.'
                  : google
                    ? `Signed in with Google as ${google.email}. Add your number once: deliveries and order updates need it.`
                    : 'One number for shopping, orders and returns. New here? We create your account.'}
              </p>

              {error && (
                <div role="alert" className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 rounded-lg mb-4">
                  {error}
                </div>
              )}

              {!showOtpInput ? (
                <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-3" noValidate>
                  <label htmlFor="login-phone" className="text-sm font-medium text-gray-800">Mobile number</label>
                  <div className="field flex items-center overflow-hidden">
                    <span className="shrink-0 border-r border-gray-200 px-3 py-3 text-sm text-gray-600">+91</span>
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
                    className="btn w-full py-3 text-sm"
                  >
                    {loading ? 'Sending OTP…' : 'Continue'}
                  </button>
                  {googleOn && !google ? (
                    <>
                      <div className="flex items-center gap-3 text-xs text-gray-500" aria-hidden="true">
                        <span className="h-px flex-1 bg-gray-200" />or<span className="h-px flex-1 bg-gray-200" />
                      </div>
                      <button type="button" onClick={startGoogle} disabled={loading} className="btn-plain w-full py-3 text-sm">
                        <GoogleMark /> Continue with Google
                      </button>
                    </>
                  ) : null}
                  {google ? (
                    <button type="button" onClick={() => setGoogle(null)} className="text-sm font-medium text-brand hover:underline">
                      Use another way
                    </button>
                  ) : null}
                  <p className="text-xs text-center text-gray-600">
                    By continuing you agree to our{' '}
                    <Link href="/policies/terms" className="font-medium text-brand hover:underline">Terms of use</Link>
                    {' '}and{' '}
                    <Link href="/policies/privacy" className="font-medium text-brand hover:underline">Privacy policy</Link>.
                  </p>
                </form>
              ) : (
                <form onSubmit={handleOtpSubmit} className="flex flex-col gap-3">
                  {devOtpHint && (
                    <p className="text-xs text-center rounded-lg border border-amber-200 bg-amber-50 text-amber-900 px-3 py-2">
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
                    className="field px-4 py-3 text-sm tracking-[0.3em] font-mono text-center"
                    placeholder="Enter 6-digit OTP"
                    required
                    pattern="[0-9]{6}"
                    maxLength="6"
                    inputMode="numeric"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn w-full py-3 text-sm"
                  >
                    {loading ? 'Verifying…' : 'Verify and continue'}
                  </button>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => { setShowOtpInput(false); setOtp(''); setError(''); }}
                      className="min-h-11 text-sm text-gray-700 hover:text-brand"
                    >
                      Change number
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePhoneSubmit()}
                      disabled={resendIn > 0 || loading}
                      className="min-h-11 text-sm font-medium text-brand hover:underline disabled:text-gray-500 disabled:no-underline"
                    >
                      {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                    </button>
                  </div>
                </form>
              )}

              <p className="text-xs text-center text-gray-600 mt-5 leading-relaxed">
                <Link href="/help" className="underline hover:text-brand">Need help signing in?</Link>
              </p>
            </>
          ) : (
            <>
              <h1 className="mb-1 text-lg font-semibold text-gray-900">Welcome to Oykloom</h1>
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
                  className="field px-4 py-3 text-sm"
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
                  className="field px-4 py-3 text-sm"
                  value={profile.email}
                  onChange={e => setProfile({ ...profile, email: e.target.value })}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="btn w-full py-3 text-sm"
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
    <Suspense fallback={<div className="min-h-screen bg-canvas flex items-center justify-center"><p className="text-sm text-gray-600">Loading…</p></div>}>
      <LoginForm />
    </Suspense>
  );
}
