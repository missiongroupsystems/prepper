'use client';

/**
 * Toaster — sonner, dressed as Mission Sourcing's toast: top-right, an inverse card (`--toast`,
 * near-black on light, raised grey on dark) with the popover shadow, a 1.5-stroke icon whose
 * SHAPE says the kind (never colour alone), sentence-case text and a close button. A press
 * anywhere on a toast dismisses it (lib/toast-click-dismiss.ts, from Sourcing).
 *
 * Use toasts for mutation outcomes. A failed page read is an inline error; a field error stays
 * under its field.
 */
import { Toaster as Sonner } from 'sonner';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import { useTheme } from '@/components/theme';
import { useToastClickDismiss } from '@/lib/toast-click-dismiss';
import { Spinner } from './Spinner';

const DEFAULT_DURATION_MS = 5000;

const ICON_CLASSES = 'size-[18px] text-toast-foreground';

export function Toaster() {
  const { resolvedTheme } = useTheme();
  useToastClickDismiss();
  return (
    <Sonner
      position="top-right"
      theme={resolvedTheme}
      duration={DEFAULT_DURATION_MS}
      closeButton
      icons={{
        success: <CheckCircle2 className={ICON_CLASSES} strokeWidth={1.5} aria-hidden="true" />,
        error: <AlertCircle className={ICON_CLASSES} strokeWidth={1.5} aria-hidden="true" />,
        warning: <AlertTriangle className={ICON_CLASSES} strokeWidth={1.5} aria-hidden="true" />,
        info: <Info className={ICON_CLASSES} strokeWidth={1.5} aria-hidden="true" />,
        loading: <Spinner />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'group flex w-full cursor-pointer items-start gap-2.5 rounded-card border border-toast-border bg-toast p-3.5 pr-9 text-toast-foreground shadow-[var(--shadow-popover)] font-sans',
          icon: 'mt-0.5 shrink-0',
          content: 'flex min-w-0 flex-1 flex-col gap-0.5',
          title: 'text-meta font-medium text-toast-foreground',
          description: 'text-[12.5px] text-toast-foreground/80',
          actionButton:
            'shrink-0 self-center rounded-button bg-toast-foreground px-3 py-1 text-meta font-medium text-toast',
          cancelButton:
            'shrink-0 self-center rounded-button bg-toast-foreground/10 px-3 py-1 text-meta font-medium text-toast-foreground',
          closeButton:
            'absolute top-3.5 right-3 grid size-5 place-items-center rounded-full text-toast-foreground/70 transition-colors duration-(--dur-quick) hover:text-toast-foreground [&_svg]:size-3.5',
        },
      }}
    />
  );
}
