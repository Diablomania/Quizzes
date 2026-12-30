"use client";

import { createContext, use, useCallback, useEffect, useState } from "react";

type Toast = { id: number; text: string; failed: boolean };
const ToastContext = createContext<(text: string, failed?: boolean) => void>(() => {});

/** const toast = useToast(); toast("Quiz saved"); */
export const useToast = () => use(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);

  const show = useCallback((text: string, failed = false) => {
    setToast((last) => ({ id: (last?.id ?? 0) + 1, text, failed }));
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.failed ? 8000 : 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center">
        {toast && (
          <p
            key={toast.id}
            className={`rounded-md px-4 py-3 font-semibold text-white ${toast.failed ? "bg-danger" : "bg-pass"}`}
          >
            {toast.text}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
