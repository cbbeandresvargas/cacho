import { Show } from 'solid-js';
import { WarningIcon } from './Icons';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm: () => void;
}

interface ConfirmModalProps {
  request: ConfirmRequest | null;
  onClose: () => void;
}

export default function ConfirmModal(props: ConfirmModalProps) {
  return (
    <Show when={props.request}>
      {(req) => (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
          aria-describedby="confirm-modal-desc"
          class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 dark:bg-black/75 backdrop-blur-xs p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) props.onClose();
          }}
        >
          <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-xs p-5 text-center modal-animate">
            <div class="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto mb-3">
              <WarningIcon class="w-6 h-6" />
            </div>
            <h3
              id="confirm-modal-title"
              class="text-base font-bold text-slate-900 dark:text-white"
            >
              {req().title}
            </h3>
            <p
              id="confirm-modal-desc"
              class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 mb-5 leading-relaxed"
            >
              {req().message}
            </p>
            <div class="flex gap-2.5">
              <button
                type="button"
                onClick={() => props.onClose()}
                class="flex-1 min-h-11 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-xl transition active:scale-95 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  req().onConfirm();
                  props.onClose();
                }}
                class="flex-1 min-h-11 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl transition active:scale-95 cursor-pointer"
              >
                {req().confirmLabel ?? 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </Show>
  );
}
