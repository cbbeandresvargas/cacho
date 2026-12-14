import { createMemo, For, Show } from 'solid-js';
import {
  getRankedStandings,
  type GameStatus,
  type Player,
  type RoundRecord,
} from '../game/cacho';
import { CloseIcon, CrownIcon, ResetIcon, TrophyIcon } from './Icons';

interface GameSummaryModalProps {
  open: boolean;
  players: readonly Player[];
  gameStatus: GameStatus;
  history: readonly RoundRecord[];
  onRematch: () => void;
  onClearHistory: () => void;
  onClose: () => void;
}

export default function GameSummaryModal(props: GameSummaryModalProps) {
  const standings = createMemo(() => getRankedStandings(props.players));
  const topScore = createMemo(() => standings()[0]?.stats.total ?? 0);
  const canRecordRound = createMemo(
    () =>
      props.players.length > 0 && (props.gameStatus.finished || topScore() > 0),
  );

  const hasWinsOrHistory = createMemo(
    () => props.history.length > 0 || props.players.some((p) => p.wins > 0),
  );

  const winsLeaderboard = createMemo(() =>
    [...props.players].sort((a, b) => b.wins - a.wins),
  );

  const headerTitle = createMemo(() => {
    if (props.gameStatus.reason === 'dormida')
      return '¡Dormida! Partida ganada';
    if (props.gameStatus.reason === 'complete') return '¡Partida terminada!';
    return 'Posiciones y resumen';
  });

  const winnersLabel = createMemo(() => {
    const list = standings();
    if (list.length === 0 || topScore() === 0) return '';
    const winners = list.filter((s) => s.rank === 1).map((s) => s.name);
    if (winners.length === 1) return `Ganador: ${winners[0]}`;
    return `Empate en 1er lugar: ${winners.join(' y ')}`;
  });

  return (
    <Show when={props.open}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="summary-modal-title"
        class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs sm:p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) props.onClose();
        }}
      >
        <div class="bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full sm:max-w-md max-h-[88dvh] flex flex-col overflow-hidden sheet-animate pb-safe sm:pb-0">
          {/* Indicador deslizable móvil */}
          <div class="pt-2.5 pb-1 flex justify-center sm:hidden bg-slate-50 dark:bg-slate-800/70">
            <div class="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
          </div>

          {/* Cabecera */}
          <div class="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div
                class={[
                  'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                  props.gameStatus.finished
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400',
                ]}
              >
                <TrophyIcon class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <h3
                  id="summary-modal-title"
                  class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-tight truncate"
                >
                  {headerTitle()}
                </h3>
                <Show when={winnersLabel()}>
                  <p class="text-xs font-semibold text-amber-600 dark:text-amber-400 truncate">
                    {winnersLabel()}
                  </p>
                </Show>
              </div>
            </div>

            <button
              type="button"
              onClick={() => props.onClose()}
              aria-label="Cerrar resumen"
              class="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 flex items-center justify-center transition shrink-0 cursor-pointer"
            >
              <CloseIcon class="w-5 h-5" />
            </button>
          </div>

          {/* Contenido scrollable */}
          <div class="p-4 sm:p-5 overflow-y-auto space-y-4">
            {/* Tabla de posiciones de la partida actual */}
            <Show
              when={standings().length > 0}
              fallback={
                <p class="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                  Añade jugadores para ver las posiciones.
                </p>
              }
            >
              <div class="space-y-2">
                <For each={standings()}>
                  {(entry) => (
                    <div
                      class={[
                        'px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3',
                        entry.rank === 1 && topScore() > 0
                          ? 'bg-amber-50/90 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/80',
                      ]}
                    >
                      <div class="flex items-center gap-2.5 min-w-0">
                        <span
                          class={[
                            'w-7 h-7 rounded-lg font-mono-num text-xs font-extrabold flex items-center justify-center shrink-0',
                            entry.rank === 1 && topScore() > 0
                              ? 'bg-amber-500 text-white'
                              : entry.rank === 2
                                ? 'bg-slate-300 dark:bg-slate-600 text-slate-800 dark:text-white'
                                : entry.rank === 3
                                  ? 'bg-orange-200 dark:bg-orange-500/30 text-orange-800 dark:text-orange-200'
                                  : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300',
                          ]}
                        >
                          {entry.rank}°
                        </span>

                        <div class="min-w-0">
                          <div class="flex items-center gap-1.5">
                            <Show when={entry.rank === 1 && topScore() > 0}>
                              <CrownIcon class="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            </Show>
                            <span class="font-bold text-sm text-slate-900 dark:text-white truncate">
                              {entry.name}
                            </span>
                            <Show when={entry.stats.hasDormida}>
                              <span class="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-amber-500 text-slate-950 rounded-full shrink-0">
                                Dormida
                              </span>
                            </Show>
                          </div>
                          <div class="text-[11px] text-slate-500 dark:text-slate-400 font-mono-num">
                            {entry.stats.filledCount}/11 casillas
                          </div>
                        </div>
                      </div>

                      <div class="text-right shrink-0">
                        <div class="font-mono-num text-lg font-extrabold text-slate-900 dark:text-white leading-none">
                          {entry.stats.total}
                        </div>
                        <Show when={entry.rank > 1 && topScore() > 0}>
                          <div class="font-mono-num text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {entry.diffFromTop} pts
                          </div>
                        </Show>
                      </div>
                    </div>
                  )}
                </For>
              </div>
            </Show>

            {/* Contador de victorias por jugador e Historial */}
            <Show when={hasWinsOrHistory()}>
              <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Victorias por jugador
                  </h4>
                  <button
                    type="button"
                    onClick={() => props.onClearHistory()}
                    class="text-[11px] font-semibold text-rose-500 hover:text-rose-600 dark:text-rose-400 dark:hover:text-rose-300 transition cursor-pointer"
                  >
                    Borrar historial
                  </button>
                </div>

                {/* Marcador acumulado de victorias */}
                <div class="flex flex-wrap gap-1.5">
                  <For each={winsLeaderboard()}>
                    {(player) => (
                      <div
                        class={[
                          'px-2.5 py-1.5 rounded-xl border text-xs flex items-center gap-1.5',
                          player.wins > 0
                            ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-200 dark:border-amber-500/40 text-amber-900 dark:text-amber-200'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400',
                        ]}
                      >
                        <TrophyIcon
                          class={
                            player.wins > 0
                              ? 'w-3.5 h-3.5 text-amber-500 shrink-0'
                              : 'w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0'
                          }
                        />
                        <span class="font-semibold max-w-28 truncate">
                          {player.name}
                        </span>
                        <span class="font-mono-num font-extrabold">
                          {player.wins}
                        </span>
                      </div>
                    )}
                  </For>
                </div>

                {/* Historial de rondas anteriores */}
                <Show when={props.history.length > 0}>
                  <div>
                    <h5 class="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                      Partidas anteriores ({props.history.length})
                    </h5>
                    <div class="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                      <For each={props.history}>
                        {(round, idx) => (
                          <div class="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/50 flex items-center justify-between text-xs gap-2">
                            <div class="flex items-center gap-1.5 min-w-0">
                              <span class="font-mono-num text-slate-400 dark:text-slate-500 shrink-0">
                                #{props.history.length - idx()}
                              </span>
                              <span class="font-semibold text-slate-700 dark:text-slate-200 truncate">
                                {round.winnerNames.join(' & ')}
                              </span>
                              <Show when={round.hasDormida}>
                                <span class="text-[10px] font-bold text-amber-600 dark:text-amber-400 shrink-0">
                                  ★ Dormida
                                </span>
                              </Show>
                            </div>
                            <span class="font-mono-num font-bold text-slate-600 dark:text-slate-300 shrink-0">
                              {round.topScore} pts
                            </span>
                          </div>
                        )}
                      </For>
                    </div>
                  </div>
                </Show>
              </div>
            </Show>
          </div>

          {/* Botones de acción */}
          <div class="px-4 sm:px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row gap-2">
            <Show when={canRecordRound()}>
              <button
                type="button"
                onClick={() => props.onRematch()}
                class="flex-1 min-h-11 py-2.5 px-4 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <ResetIcon class="w-4 h-4" />
                <span>
                  {props.gameStatus.finished
                    ? 'Revancha (nueva partida)'
                    : 'Cerrar ronda y revancha'}
                </span>
              </button>
            </Show>
            <button
              type="button"
              onClick={() => props.onClose()}
              class="min-h-11 py-2.5 px-4 bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition active:scale-95 cursor-pointer"
            >
              {props.gameStatus.finished ? 'Seguir editando' : 'Cerrar'}
            </button>
          </div>
        </div>
      </div>
    </Show>
  );
}
