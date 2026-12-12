import { createContext, useContext } from 'react';

export type Notify = (message: string, tone?: 'success' | 'error') => void;
export const ToastContext = createContext<Notify>(() => {});

export function useToast() {
  return useContext(ToastContext);
}
