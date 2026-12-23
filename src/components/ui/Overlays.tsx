import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Primitives';
import type { ToastMessage } from '@/context/StoreContext';
import { classNames } from '@/utils/format';

interface ModalProps {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal-950/65 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={classNames(
          'cp-surface w-full rounded-lg shadow-popover animate-fade-in',
          maxWidthClass,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b cp-divider px-5 py-4">
          <div>
            <h3 className="font-display text-base font-bold cp-text-primary">{title}</h3>
            {description && <p className="mt-0.5 text-xs cp-text-muted">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-charcoal-500 hover:bg-ivory-200 dark:hover:bg-charcoal-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidthClass="max-w-md">
      <p className="text-sm cp-text-secondary leading-relaxed">{message}</p>
      <div className="mt-5 flex items-center justify-end gap-2">
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          variant={destructive ? 'danger' : 'primary'}
          size="sm"
          onClick={() => {
            onConfirm();
            onCancel();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

interface SlideDrawerProps {
  open: boolean;
  title: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
  widthClass?: string;
}

export function SlideDrawer({
  open,
  title,
  subtitle,
  headerRight,
  onClose,
  children,
  widthClass = 'max-w-2xl',
}: SlideDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-charcoal-950/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={classNames(
          'flex h-full w-full flex-col bg-ivory-100 shadow-drawer animate-slide-in-right dark:bg-charcoal-950 border-l cp-divider',
          widthClass,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b cp-divider bg-ivory-50 px-5 py-4 dark:bg-charcoal-900">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold cp-text-primary truncate">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs cp-text-muted truncate">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {headerRight}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="rounded-md border cp-divider p-1.5 text-charcoal-500 hover:bg-ivory-200 dark:hover:bg-charcoal-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const icon =
          toast.tone === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : toast.tone === 'warning' ? (
            <AlertTriangle className="h-4 w-4 text-ember-400 shrink-0" />
          ) : toast.tone === 'error' ? (
            <XCircle className="h-4 w-4 text-brick-500 shrink-0" />
          ) : (
            <Info className="h-4 w-4 text-charcoal-300 shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-2.5 rounded-md border border-charcoal-700 bg-charcoal-900 px-3.5 py-2.5 text-ivory-50 shadow-popover animate-fade-in"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold leading-snug">{toast.title}</p>
              {toast.detail && (
                <p className="mt-0.5 text-[11px] text-charcoal-300 leading-snug">{toast.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-charcoal-400 hover:text-ivory-50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
