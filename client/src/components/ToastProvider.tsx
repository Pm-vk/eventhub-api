import { CheckCircle2, CircleAlert, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ToastContext, type Notify } from '../hooks/use-toast';

type Toast = { id: number; message: string; tone: 'success' | 'error' };
let nextId = 0;

function ToastItem({
  toast,
  dismiss,
}: {
  toast: Toast;
  dismiss: (id: number) => void;
}) {
  useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), 5500);
    return () => window.clearTimeout(timer);
  }, [dismiss, toast.id]);

  const Icon = toast.tone === 'error' ? CircleAlert : CheckCircle2;
  return (
    <div className="panel flex items-start gap-3 p-4 shadow-lg">
      <Icon
        className={toast.tone === 'error' ? 'text-danger' : 'text-accent'}
        size={20}
        aria-hidden="true"
      />
      <p
        className="flex-1 text-sm font-bold"
        role={toast.tone === 'error' ? 'alert' : 'status'}
      >
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="Dismiss notification"
        className="rounded p-0.5 text-muted"
        onClick={() => dismiss(toast.id)}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const notify = useCallback<Notify>((message, tone = 'success') => {
    const id = nextId++;
    setToast({ id, message, tone });
  }, []);
  const dismiss = useCallback((id: number) => {
    setToast((current) => (current?.id === id ? null : current));
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div
        className="fixed inset-x-4 bottom-4 z-50 ml-auto grid max-w-sm gap-2 sm:left-auto sm:bottom-6 sm:right-6"
        aria-label="Notifications"
      >
        {toast && <ToastItem key={toast.id} toast={toast} dismiss={dismiss} />}
      </div>
    </ToastContext.Provider>
  );
}
