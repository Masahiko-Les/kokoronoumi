import { useEffect, useState, type ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  label: string;
  variant?: 'sheet' | 'dialog';
  dismissible?: boolean;
  /** ゆっくりと現れる */
  slow?: boolean;
}

/** 海の上に重なる、半透明のシート */
export function Sheet({ open, onClose, children, label, variant = 'sheet', dismissible = true, slow = false }: Props) {
  const [mounted, setMounted] = useState(open);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
      return () => cancelAnimationFrame(id);
    }
    setShown(false);
    const tm = window.setTimeout(() => setMounted(false), 420);
    return () => window.clearTimeout(tm);
  }, [open]);

  useEffect(() => {
    if (!open || !dismissible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, dismissible]);

  if (!mounted) return null;

  return (
    <div className={`sheet-root sheet-root--${variant} ${shown ? 'is-shown' : ''} ${slow ? 'is-slow' : ''}`}>
      <div className="sheet-backdrop" onClick={dismissible ? onClose : undefined} />
      <div className={`sheet-panel sheet-panel--${variant}`} role="dialog" aria-modal="true" aria-label={label}>
        {variant === 'sheet' && <div className="sheet-grip" aria-hidden="true" />}
        {children}
      </div>
    </div>
  );
}
