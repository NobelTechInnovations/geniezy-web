'use client';

import { createContext, useCallback, useContext, useState } from 'react';

// Lightweight toast system — replaces raw `alert()` calls found around the
// app (e.g. ProductCard.js's "Added X to cart!" stub) with a non-blocking,
// dismissible notification instead of a modal JS dialog that halts the page.
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    const takeBack = () => setToasts((prev) => prev.filter((t) => t.id !== id));
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(takeBack, 3000);
    return takeBack;
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 items-center px-4 w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto max-w-sm rounded-[10px] px-4 py-2.5 text-center text-sm font-medium text-white shadow-lg ${
              t.type === 'error' ? 'bg-red-700' : 'bg-gray-900'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// Returns a `showToast(message, type)` function; what that returns takes the
// message back before its time. Falls back to a no-op if called outside the
// provider rather than crashing, so components stay resilient even before the
// provider is wired up everywhere.
export function useToast() {
  const ctx = useContext(ToastContext);
  return ctx || (() => () => {});
}
