import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error";

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

let listeners: Array<(toast: ToastItem) => void> = [];
// Buffers toasts fired before <Toaster/>'s mount effect has subscribed —
// e.g. a descendant deep in the page tree can run its own mount effect
// (and call showToast) before Toaster's sibling effect further down the
// tree has registered, since React fires effects in tree order. Flushed
// as soon as a listener subscribes, so callers never need to know or care
// about mount order.
let pending: ToastItem[] = [];
let nextId = 0;

/** Fires a small, auto-dismissing toast — e.g. `showToast("Data synchronized successfully")`. */
export function showToast(message: string, variant: ToastVariant = "success") {
  const toast: ToastItem = { id: ++nextId, message, variant };
  if (listeners.length === 0) {
    pending.push(toast);
    return;
  }
  listeners.forEach((listen) => listen(toast));
}

const AUTO_DISMISS_MS = 3500;

// Minimal, self-contained toast viewport — no external toast library
// installed, so this covers the "small success toast, auto dismiss" system
// requirement without adding a dependency. Mount once in AppLayout; call
// showToast() from anywhere.
export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    function handleToast(toast: ToastItem) {
      setToasts((current) => [...current, toast]);
      setTimeout(() => {
        setToasts((current) => current.filter((t) => t.id !== toast.id));
      }, AUTO_DISMISS_MS);
    }
    listeners.push(handleToast);
    if (pending.length) {
      pending.forEach(handleToast);
      pending = [];
    }
    return () => {
      listeners = listeners.filter((listen) => listen !== handleToast);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={cn(
            "animate-fade-slide-up bg-popover text-popover-foreground pointer-events-auto flex items-center gap-2 rounded-lg border px-4 py-3 text-sm shadow-xl"
          )}
        >
          {toast.variant === "success" ? (
            <CheckCircle2
              className="text-status-good size-4 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <XCircle
              className="text-status-critical size-4 shrink-0"
              aria-hidden="true"
            />
          )}
          {toast.message}
        </div>
      ))}
    </div>
  );
}
