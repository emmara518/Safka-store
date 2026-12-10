import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export function Modal({
  open,
  onClose,
  title,
  children,
  variant = 'dialog',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  variant?: 'dialog' | 'bottomSheet';
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center bg-black/50 ${
        variant === 'bottomSheet' ? 'items-end sm:items-center p-0 sm:p-4' : 'items-center p-4'
      }`}
    >
      <div
        className="fixed inset-0"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        className={`relative z-10 w-full sm:max-w-md bg-white border border-[#E8E8E8] max-h-[85vh] flex flex-col overflow-hidden ${
          variant === 'bottomSheet' ? 'rounded-t-2xl sm:rounded-2xl' : 'rounded-2xl'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E8E8E8]">
          <h3 className="text-base font-extrabold text-[#171717]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-neutral-500 hover:bg-[#F7F7F7] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7900]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
