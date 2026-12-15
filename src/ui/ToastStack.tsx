import { gameStore, type ToastNotice } from '../core/store';

interface ToastStackProps {
  toasts: ToastNotice[];
}

export function ToastStack({ toasts }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <aside
      class="pointer-events-none fixed top-20 left-4 z-40 flex w-96 max-w-[calc(100vw-2rem)] flex-col gap-2"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          class="pointer-events-auto flex items-start justify-between gap-3 rounded-lg border border-[var(--border-brass)] bg-[#11151f]/96 px-4 py-3.5 shadow-lg"
        >
          <div>
            <div class="text-sm font-semibold text-[#d4a84f]">{toast.title}</div>
            <div class="mt-1 text-sm leading-snug text-[#ece4d4]">{toast.detail}</div>
          </div>
          <button
            type="button"
            onClick={() => gameStore.dismissToast(toast.id)}
            aria-label="Hinweis schließen"
            class="min-h-[32px] min-w-[32px] text-base text-[#9f9687] hover:text-[#f4ede0]"
          >
            ×
          </button>
        </div>
      ))}
    </aside>
  );
}
