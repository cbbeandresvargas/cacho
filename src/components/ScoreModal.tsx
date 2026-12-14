import { createMemo, For, Show } from 'solid-js';
import {
  CATEGORIES,
  type CategoryId,
  type CellValue,
  type NumericCategory,
  type Player,
  type SpecialCategory,
} from '../game/cacho';
import { CloseIcon, EraserIcon, XCircleIcon } from './Icons';

export interface ActiveScoreSelection {
  player: Player;
  categoryId: CategoryId;
}

interface ScoreModalProps {
  selection: ActiveScoreSelection | null;
  onSelect: (value: CellValue) => void;
  onClose: () => void;
}

export default function ScoreModal(props: ScoreModalProps) {
  return (
    <Show when={props.selection}>
      {(sel) => {
        const category = createMemo(() => CATEGORIES[sel().categoryId]);
        const currentVal = createMemo(() => sel().player.scores[sel().categoryId]);

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="score-modal-title"
            class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 dark:bg-black/75 backdrop-blur-xs sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) props.onClose();
            }}
          >
            <div class="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full sm:max-w-sm overflow-hidden sheet-animate pb-safe sm:pb-0">
              {/* Indicador visual de hoja deslizable en móvil */}
              <div class="pt-2.5 pb-1 flex justify-center sm:hidden bg-slate-50 dark:bg-slate-800/70">
                <div class="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
              </div>

              {/* Cabecera */}
              <div class="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <span class="block text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 truncate">
                    {sel().player.name}
                  </span>
                  <h3
                    id="score-modal-title"
                    class="text-lg font-extrabold text-slate-900 dark:text-white leading-tight"
                  >
                    {category().label} ({category().sub})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => props.onClose()}
                  aria-label="Cerrar"
                  class="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition shrink-0 cursor-pointer"
                >
                  <CloseIcon class="w-5 h-5" />
                </button>
              </div>

              {/* Opciones de puntaje */}
              <div class="p-5">
                <p class="text-xs text-slate-500 dark:text-slate-400 mb-3 font-medium">
                  Selecciona el puntaje obtenido:
                </p>

                <Show
                  when={category().type === 'num'}
                  fallback={
                    <div class="grid grid-cols-1 gap-2.5">
                      <For each={(category() as SpecialCategory).options}>
                        {(opt) => (
                          <button
                            type="button"
                            onClick={() => props.onSelect(opt.val)}
                            class={[
                              'min-h-13 py-3.5 px-4 rounded-xl border font-bold text-base flex items-center justify-between transition active:scale-95 cursor-pointer',
                              currentVal() === opt.val
                                ? 'bg-amber-500 border-amber-600 text-white shadow-sm'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-100',
                            ]}
                          >
                            <span>{opt.label}</span>
                            <span
                              class={[
                                'font-mono-num text-sm px-2.5 py-0.5 rounded-lg',
                                currentVal() === opt.val
                                  ? 'bg-amber-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300',
                              ]}
                            >
                              +{opt.val}
                            </span>
                          </button>
                        )}
                      </For>
                    </div>
                  }
                >
                  <div class="grid grid-cols-3 gap-2.5">
                    <For each={(category() as NumericCategory).options}>
                      {(num) => {
                        const diceCount = createMemo(
                          () => num / (category() as NumericCategory).dieValue,
                        );
                        return (
                          <button
                            type="button"
                            onClick={() => props.onSelect(num)}
                            class={[
                              'min-h-16 py-3 px-2 rounded-xl border font-mono-num font-bold text-xl flex flex-col items-center justify-center transition active:scale-95 cursor-pointer',
                              currentVal() === num
                                ? 'bg-amber-500 border-amber-600 text-white shadow-sm'
                                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-amber-400 dark:hover:border-amber-500 hover:bg-amber-50 dark:hover:bg-slate-700/80 text-slate-800 dark:text-slate-100',
                            ]}
                          >
                            <span>{num}</span>
                            <span
                              class={[
                                'text-[11px] font-sans font-medium mt-0.5',
                                currentVal() === num
                                  ? 'text-amber-100'
                                  : 'text-slate-400 dark:text-slate-400',
                              ]}
                            >
                              {diceCount()}{' '}
                              {diceCount() === 1 ? 'dado' : 'dados'}
                            </span>
                          </button>
                        );
                      }}
                    </For>
                  </div>
                </Show>

                {/* Acciones extra: Tachar / Deshacer */}
                <div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => props.onSelect('X')}
                    class="w-full min-h-12 py-3 px-4 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    <XCircleIcon class="w-5 h-5" />
                    <span>Borrar casilla / Tachar (0 pts)</span>
                  </button>

                  <Show when={currentVal() !== null}>
                    <button
                      type="button"
                      onClick={() => props.onSelect(null)}
                      class="w-full min-h-11 py-2.5 px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition active:scale-95 cursor-pointer"
                    >
                      <EraserIcon class="w-4 h-4" />
                      <span>Deshacer (dejar casilla libre)</span>
                    </button>
                  </Show>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </Show>
  );
}
