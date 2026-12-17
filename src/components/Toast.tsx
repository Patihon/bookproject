import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export type ToastKind = 'success' | 'error' | 'info';
export interface ToastMessage { id: string; kind: ToastKind; text: string }

interface ToastProps {
  messages: ToastMessage[];
  onDismiss: (id: string) => void;
}

const icons: Record<ToastKind, ReactNode> = {
  success: <CheckCircle2 size={19} />,
  error: <XCircle size={19} />,
  info: <Info size={19} />,
};

export function Toasts({ messages, onDismiss }: ToastProps) {
  return (
    <div className="toast-stack" aria-live="polite">
      {messages.map((message) => (
        <div key={message.id} className={`toast toast-${message.kind}`}>
          {icons[message.kind]}<span>{message.text}</span>
          <button className="toast-close" aria-label="Dismiss notification" onClick={() => onDismiss(message.id)}><X size={16} /></button>
        </div>
      ))}
    </div>
  );
}
