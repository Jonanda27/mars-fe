"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';

export type ConfirmVariant = 'primary' | 'danger' | 'warning' | 'success';

export interface ConfirmOptions {
  readonly title?: string;
  readonly message: string;
  readonly confirmText?: string;
  readonly cancelText?: string;
  readonly variant?: ConfirmVariant;
}

interface ConfirmModalProps extends ConfirmOptions {
  readonly isOpen: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

const VARIANT_STYLES: Record<
  ConfirmVariant,
  {
    headerBg: string;
    buttonBg: string;
    iconBg: string;
    icon: React.ReactNode;
  }
> = {
  primary: {
    headerBg: 'bg-[#3c8dbc]',
    buttonBg: 'bg-[#3c8dbc] hover:bg-[#367fa9]',
    iconBg: 'bg-blue-50 text-[#3c8dbc] border-blue-200',
    icon: <Info className="w-5 h-5" />,
  },
  danger: {
    headerBg: 'bg-[#dd4b39]',
    buttonBg: 'bg-[#dd4b39] hover:bg-[#c0392b]',
    iconBg: 'bg-red-50 text-[#dd4b39] border-red-200',
    icon: <ShieldAlert className="w-5 h-5" />,
  },
  warning: {
    headerBg: 'bg-[#f39c12]',
    buttonBg: 'bg-[#f39c12] hover:bg-[#d98200]',
    iconBg: 'bg-amber-50 text-[#f39c12] border-amber-200',
    icon: <AlertTriangle className="w-5 h-5" />,
  },
  success: {
    headerBg: 'bg-[#00a65a]',
    buttonBg: 'bg-[#00a65a] hover:bg-[#008d4c]',
    iconBg: 'bg-emerald-50 text-[#00a65a] border-emerald-200',
    icon: <CheckCircle2 className="w-5 h-5" />,
  },
};

/**
 * Modal konfirmasi seragam bergaya AdminLTE MARS sebagai pengganti window.confirm() bawaan browser.
 */
export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title = 'Konfirmasi Tindakan',
  message,
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  variant = 'primary',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const style = VARIANT_STYLES[variant];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mars-confirm-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans"
      onClick={onCancel}
    >
      <div
        className="bg-white rounded-none shadow-2xl max-w-md w-full border border-slate-300 overflow-hidden animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`${style.headerBg} text-white px-4 py-3 flex items-center justify-between`}>
          <h3 id="mars-confirm-title" className="text-sm font-bold tracking-wide">
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Tutup"
            className="p-1 hover:bg-white/20 text-white cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex items-start gap-3.5">
          <div className={`w-10 h-10 flex items-center justify-center border shrink-0 ${style.iconBg}`}>
            {style.icon}
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line pt-0.5">
            {message}
          </p>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-none cursor-pointer transition-colors"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            autoFocus
            className={`px-4 py-2 text-xs font-bold text-white rounded-none cursor-pointer shadow-xs transition-colors ${style.buttonBg}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Hook helper untuk memanggil ConfirmModal secara imperatif (Promise<boolean>)
 * tanpa menduplikasi state modal di setiap halaman.
 */
export const useConfirmDialog = () => {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null);

  const settle = useCallback((result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setOptions(null);
    if (resolve) resolve(result);
  }, []);

  const askConfirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    if (resolverRef.current) {
      resolverRef.current(false);
    }
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
    };
  }, []);

  const confirmDialog = (
    <ConfirmModal
      isOpen={Boolean(options)}
      title={options?.title}
      message={options?.message || ''}
      confirmText={options?.confirmText}
      cancelText={options?.cancelText}
      variant={options?.variant}
      onConfirm={() => settle(true)}
      onCancel={() => settle(false)}
    />
  );

  return { askConfirm, confirmDialog };
};
