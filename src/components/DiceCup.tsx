import { createSignal, For, Show } from 'solid-js';
import type { Player } from '../game/cacho';
import {
  detectCombo,
  grantsFreshRolls,
  isComplete,
  MAX_FLIPS,
  MAX_ROLLS,
  suggestScores,
} from '../game/dice';
import { CloseIcon, DiceIcon } from './Icons';

const DICE_COUNT = 5;

const PIPS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function randomDie() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return (buf[0]! % 6) + 1;
}

function Die(props: { value: number; held: boolean; rolling: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={props.onToggle}
      aria-label={`Dado ${props.value}${props.held ? ' (guardado)' : ''}`}
      aria-pressed={props.held ? "true" : "false"}
      class={[
        'w-14 h-14 sm:w-16 sm:h-16 grid grid-cols-3 grid-rows-3 p-2 rounded-xl border-2 bg-white shadow-md transition cursor-pointer',
        props.held ? 'border-amber-500 ring-2 ring-amber-400 -translate-y-1' : 'border-slate-300',
        props.rolling && !props.held ? 'dice-shake' : '',
      ]}
    >
      <For each={Array.from({ length: 9 }, (_, i) => i)}>
        {(i) => (
          <span class="flex items-center justify-center">
            <Show when={PIPS[props.value]?.includes(i)}>
              <span class="w-2.5 h-2.5 rounded-full bg-slate-900" />
            </Show>
          </span>
        )}
      </For>
    </button>
  );
}

interface DiceCupProps {
  players: readonly Player[];
  focusedPlayerId: string | null;
}

export default function DiceCup(props: DiceCupProps) {
  const [open, setOpen] = createSignal(false);
  const [dice, setDice] = createSignal<number[]>(Array(DICE_COUNT).fill(0));
  const [held, setHeld] = createSignal<boolean[]>(Array(DICE_COUNT).fill(false));
  const [rolls, setRolls] = createSignal(0);
  const [rolling, setRolling] = createSignal(false);
  const [manual, setManual] = createSignal(false);
  const [flips, setFlips] = createSignal(0);
  const [flipMode, setFlipMode] = createSignal(false);
  const [notice, setNotice] = createSignal('');
  const [chosenId, setChosenId] = createSignal<string | null>(null);

  const player = () =>
    props.players.find((p) => p.id === (chosenId() ?? props.focusedPlayerId)) ??
    props.players[0];
  const suggestions = () => {
    const p = player();
    return p && rolls() > 0 && !rolling()
      ? suggestScores(dice(), p.scores, rolls())
      : [];
  };
  const combo = () => (rolls() > 0 && !rolling() ? detectCombo(dice()) : null);

  const finishRoll = () => {
    const p = player();
    const n = rolls() + 1;
    setRolls(n);
    setFlips(0);
    setFlipMode(false);
    setNotice('');
    if (n === 1 && p && grantsFreshRolls(dice(), p.scores)) {
      setNotice(
        'Repetiste una jugada de mano que ya tenías anotada de mano: vuelves a tener todos tus tiros.',
      );
      setRolls(0);
      setHeld(Array(DICE_COUNT).fill(false));
    }
  };

  const reset = () => {
    setDice(Array(DICE_COUNT).fill(manual() ? 1 : 0));
    setHeld(Array(DICE_COUNT).fill(false));
    setRolls(0);
    setFlips(0);
    setFlipMode(false);
    setNotice('');
  };

  const roll = () => {
    if (rolling() || rolls() >= MAX_ROLLS) return;
    setRolling(true);
    navigator.vibrate?.(40);
    setTimeout(() => {
      const h = held();
      setDice((d) => d.map((v, i) => (h[i] && v ? v : randomDie())));
      setRolling(false);
      finishRoll();
    }, 600);
  };

  const cycleManual = (i: number) =>
    setDice((d) => d.map((v, j) => (j === i ? (v % 6) + 1 : v)));

  const toggle = (i: number) => {
    if (manual()) return cycleManual(i);
    if (flipMode()) {
      if (flips() >= MAX_FLIPS) return;
      setDice((d) => d.map((v, j) => (j === i ? 7 - v : v)));
      setFlips((f) => f + 1);
      return;
    }
    if (rolls() === 0 || rolls() >= MAX_ROLLS) return;
    setHeld((h) => h.map((v, j) => (j === i ? !v : v)));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Abrir cubilete virtual"
        title="Cubilete virtual"
        class="fixed right-4 bottom-4 z-30 w-14 h-14 rounded-full bg-amber-500 hover:bg-amber-600 text-white shadow-lg flex items-center justify-center active:scale-95 transition cursor-pointer"
      >
        <DiceIcon class="w-7 h-7" />
      </button>

      <Show when={open()}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cubilete virtual"
          class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 dark:bg-black/75 backdrop-blur-xs p-3"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div class="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-5 modal-animate">
            <div class="flex items-center justify-between mb-4">
              <h3 class="text-base font-bold text-slate-900 dark:text-white">
                Cubilete virtual
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar"
                class="p-1 text-slate-500 cursor-pointer"
              >
                <CloseIcon class="w-5 h-5" />
              </button>
            </div>

            <div class="flex items-center gap-2 mb-3">
              <select
                value={player()?.id ?? ''}
                onChange={(e) => setChosenId(e.currentTarget.value)}
                aria-label="Jugador"
                class="flex-1 min-w-0 px-2 py-1.5 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <For each={props.players}>
                  {(p) => <option value={p.id}>{p.name}</option>}
                </For>
              </select>
              <button
                type="button"
                onClick={() => {
                  const next = !manual();
                  reset();
                  if (next) setDice(Array(DICE_COUNT).fill(1));
                  setManual(next);
                }}
                class="px-3 py-1.5 text-sm font-semibold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {manual() ? 'Dados físicos' : 'Dados virtuales'}
              </button>
            </div>

            <div class="rounded-2xl bg-emerald-700 p-4 mb-3 min-h-28 flex flex-wrap items-center justify-center gap-2.5">
              <For each={dice()}>
                {(v, i) => (
                  <Show
                    when={v > 0 || rolling()}
                    fallback={
                      <span class="w-14 h-14 sm:w-16 sm:h-16 rounded-xl border-2 border-dashed border-emerald-400/60" />
                    }
                  >
                    <Die
                      value={v || 1}
                      held={held()[i()] ?? false}
                      rolling={rolling()}
                      onToggle={() => toggle(i())}
                    />
                  </Show>
                )}
              </For>
            </div>

            <p class="text-xs text-center text-slate-500 dark:text-slate-400 mb-3">
              Tiro {rolls()} de {MAX_ROLLS}
              <Show when={manual() && rolls() < MAX_ROLLS}>
                {' '}• Toca cada dado para poner el número que te salió
              </Show>
              <Show when={!manual() && rolls() > 0 && rolls() < MAX_ROLLS}>
                {' '}• Toca un dado para guardarlo
              </Show>
            </p>

            <Show when={notice()}>
              <p class="text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 rounded-lg p-2 mb-3">
                {notice()}
              </p>
            </Show>

            <Show when={combo()}>
              <p class="text-sm font-bold text-center text-emerald-700 dark:text-emerald-400 mb-2">
                ¡{combo() === 'grande' ? 'Grande' : combo()}!
                {rolls() === 1 ? ' (de mano)' : ''}
              </p>
            </Show>

            <Show when={suggestions().length > 0}>
              <div class="mb-3">
                <p class="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Podrías anotar ({player()?.name}):
                </p>
                <div class="flex flex-wrap gap-1.5">
                  <For each={suggestions()}>
                    {(sg) => (
                      <span class="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100">
                        <b>{sg.label}</b> {sg.points} pts
                        {sg.note ? ` · ${sg.note}` : ''}
                      </span>
                    )}
                  </For>
                </div>
              </div>
            </Show>

            <div class="flex gap-2">
              <Show
                when={manual()}
                fallback={
                  <button
                    type="button"
                    onClick={roll}
                    disabled={rolling() || rolls() >= MAX_ROLLS}
                    class="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-bold cursor-pointer active:scale-95 transition"
                  >
                    {rolls() === 0 ? 'Agitar y tirar' : 'Volver a tirar'}
                  </button>
                }
              >
                <button
                  type="button"
                  onClick={finishRoll}
                  disabled={rolls() >= MAX_ROLLS || !isComplete(dice())}
                  class="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white font-bold cursor-pointer active:scale-95 transition"
                >
                  Confirmar tiro {rolls() + 1}
                </button>
              </Show>
              <button
                type="button"
                onClick={reset}
                class="px-4 py-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer active:scale-95 transition"
              >
                Nuevo turno
              </button>
            </div>

            <Show when={!manual() && rolls() >= MAX_ROLLS}>
              <button
                type="button"
                onClick={() => setFlipMode((f) => !f)}
                class={[
                  'mt-2 w-full py-2 rounded-xl text-sm font-semibold cursor-pointer border',
                  flipMode()
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200',
                ]}
              >
                Dar vuelta dados ({flips()}/{MAX_FLIPS})
                {flipMode() ? ' • toca un dado' : ''}
              </button>
            </Show>
          </div>
        </div>
      </Show>
    </>
  );
}
