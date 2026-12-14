import { Show } from 'solid-js';
import { CloseIcon, EraserIcon, ResetIcon, TrashIcon } from './Icons';

interface ResetModalProps {
  open: boolean;
  hasPlayers: boolean;
  hasHistoryOrWins: boolean;
  onResetScores: () => void;
  onClearAllRecord: () => void;
  onClose: () => void;
}

export default function ResetModal(props: ResetModalProps) {
  return (
    <Show when={props.open}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-modal-title"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 dark:bg-black/75 backdrop-blur-xs sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose();
        }}
      >
        <div class="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full sm:max-w-sm overflow-hidden sheet-animate pb-safe sm:pb-0">
          {/* Indicador deslizable móvil */}
          <div class="pt-2.5 pb-1 flex justify-center sm:hidden bg-slate-50 dark:bg-slate-800/70">
            <div class="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>

          {/* Cabecera */}
          <div class="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5">
              <div class="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <ResetIcon class="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="reset-modal-title"
                  class="text-base font-extrabold text-slate-900 dark:text-white leading-tight"
                >
                  Reiniciar partida
                </h3>
                <p class="text-xs text-slate-500 dark:text-slate-400">
                  Elige qué deseas limpiar
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => props.onClose()}
              aria-label="Cerrar"
              class="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition cursor-pointer"
            >
              <CloseIcon class="w-5 h-5" />
            </button>
          </div>

          {/* Opciones */}
          <div class="p-4 sm:p-5 space-y-2.5">
            <Show when={props.hasPlayers}>
              <button
                type="button"
                onClick={() => {
                  props.onResetScores();
                  props.onClose();
                }}
                class="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50/50 dark:hover:bg-slate-800 text-left flex items-start gap-3 transition active:scale-[0.99] cursor-pointer"
              >
                <div class="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <EraserIcon class="w-4 h-4" />
                </div>
                <div class="min-w-0">
                  <div class="text-sm font-bold text-slate-900 dark:text-white">
                    Reiniciar solo puntajes
                  </div>
                  <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    Deja los tableros en blanco y mantiene a los jugadores
                    {props.hasHistoryOrWins ? ' y sus victorias' : ''}.
                  </p>
                </div>
              </button>
            </Show>

            <button
              type="button"
              onClick={() => {
                props.onClearAllRecord();
                props.onClose();
              }}
              class="w-full p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/80 bg-rose-50/70 dark:bg-rose-950/35 hover:border-rose-400 dark:hover:border-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/55 text-left flex items-start gap-3 transition active:scale-[0.99] cursor-pointer"
            >
              <div class="w-9 h-9 rounded-lg bg-rose-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <TrashIcon class="w-4 h-4" />
              </div>
              <div class="min-w-0">
                <div class="text-sm font-bold text-rose-700 dark:text-rose-300">
                  Borrar todo el registro
                </div>
                <p class="text-xs text-rose-600/80 dark:text-rose-300/75 mt-0.5 leading-snug">
                  Borra puntajes, historial, victorias y reinicia la mesa desde
                  cero para una nueva partida.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => props.onClose()}
              class="w-full min-h-11 py-2.5 mt-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-xl transition active:scale-95 cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}
