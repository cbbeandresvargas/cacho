import { createMemo, For, Show } from 'solid-js';
import {
  CATEGORIES,
  GRID_ORDER,
  GRANDE_ORDER,
  calculatePlayerStats,
  type CategoryId,
  type CellValue,
  type GrandeCategoryId,
  type NumericCategoryId,
  type Player,
  type SpecialCategoryId,
} from '../game/cacho';
import { CrownIcon, EraserIcon, TrashIcon } from './Icons';

interface PlayerBoardProps {
  player: Player;
  isLeader: boolean;
  onOpenCell: (playerId: string, categoryId: CategoryId) => void;
  onQuickScratch: (playerId: string, categoryId: CategoryId) => void;
  onRename: (playerId: string, newName: string) => void;
  onRequestReset: (playerId: string, playerName: string) => void;
  onRequestRemove: (playerId: string, playerName: string) => void;
}

function GridCell(props: {
  playerId: string;
  categoryId: NumericCategoryId | SpecialCategoryId;
  cellIndex: number;
  value: CellValue;
  onOpen: (playerId: string, categoryId: CategoryId) => void;
  onScratch: (playerId: string, categoryId: CategoryId) => void;
}) {
  const cat = createMemo(() => CATEGORIES[props.categoryId]);

  const bgClass = createMemo(() => {
    const val = props.value;
    if (val === 'X') return 'bg-rose-50 hover:bg-rose-100/70 active:bg-rose-100';
    if (typeof val === 'number') {
      return cat().type === 'special'
        ? 'bg-amber-50/70 hover:bg-amber-50 active:bg-amber-100/80'
        : 'bg-emerald-50/50 hover:bg-emerald-50 active:bg-emerald-100/70';
    }
    return 'bg-white hover:bg-slate-50 active:bg-slate-100';
  });

  const labelClass = createMemo(() => {
    if (props.value === 'X') return 'text-rose-700/70 line-through';
    return cat().type === 'special' ? 'text-amber-700' : 'text-slate-500';
  });

  return (
    <button
      type="button"
      onClick={() => props.onOpen(props.playerId, props.categoryId)}
      onContextMenu={(e) => {
        e.preventDefault();
        props.onScratch(props.playerId, props.categoryId);
      }}
      title="Toca para anotar • Clic derecho para tachar (0)"
      class={[
        'cacho-cell h-21 sm:h-20 p-1.5 flex flex-col items-center justify-center cursor-pointer transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500',
        `cell-${props.cellIndex}`,
        bgClass(),
      ]}
    >
      <span
        class={[
          'text-[11px] font-bold uppercase tracking-tight leading-tight',
          labelClass(),
        ]}
      >
        {cat().label}
      </span>

      <span class="mt-1 leading-none">
        <Show
          when={props.value === 'X'}
          fallback={
            <Show
              when={typeof props.value === 'number'}
              fallback={
                <span class="text-slate-300 font-semibold text-xl">—</span>
              }
            >
              <span class="text-slate-900 font-mono-num font-bold text-2xl sm:text-xl">
                {props.value}
              </span>
            </Show>
          }
        >
          <span class="inline-flex items-center gap-0.5 text-rose-600 font-extrabold text-xl">
            ✕
            <span class="text-xs font-mono-num opacity-75">(0)</span>
          </span>
        </Show>
      </span>
    </button>
  );
}

function GrandeCell(props: {
  playerId: string;
  categoryId: GrandeCategoryId;
  value: CellValue;
  onOpen: (playerId: string, categoryId: CategoryId) => void;
  onScratch: (playerId: string, categoryId: CategoryId) => void;
}) {
  const cat = createMemo(() => CATEGORIES[props.categoryId]);

  const styleClass = createMemo(() => {
    const val = props.value;
    if (val === 'X') {
      return 'bg-rose-50 border-rose-300 text-rose-600 font-bold';
    }
    if (val === 100) {
      return 'bg-amber-500 border-amber-600 text-white font-extrabold shadow-xs';
    }
    if (typeof val === 'number') {
      return 'bg-emerald-50 border-emerald-300 text-emerald-800 font-mono-num font-bold';
    }
    return 'bg-slate-50 border-slate-200 text-slate-400 hover:border-amber-400 hover:bg-amber-50/40';
  });

  const displayVal = createMemo(() => {
    const val = props.value;
    if (val === 'X') return '✕ Borrada (0)';
    if (val === 100) return '★ DORMIDA';
    if (typeof val === 'number') return `${val} pts`;
    return 'Anotar';
  });

  return (
    <button
      type="button"
      onClick={() => props.onOpen(props.playerId, props.categoryId)}
      onContextMenu={(e) => {
        e.preventDefault();
        props.onScratch(props.playerId, props.categoryId);
      }}
      title="Toca para anotar • Clic derecho para tachar (0)"
      class={[
        'cacho-cell min-h-14 py-2 px-2.5 rounded-xl border flex flex-col items-center justify-center transition cursor-pointer active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500',
        styleClass(),
      ]}
    >
      <span
        class={[
          'text-[10px] font-bold uppercase tracking-wider opacity-85',
          { 'line-through': props.value === 'X' },
        ]}
      >
        {cat().label}
      </span>
      <span class="text-sm mt-0.5 leading-tight">{displayVal()}</span>
    </button>
  );
}

export default function PlayerBoard(props: PlayerBoardProps) {
  const stats = createMemo(() => calculatePlayerStats(props.player.scores));

  const handleNameChange = (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const trimmed = input.value.trim();
    if (trimmed) {
      props.onRename(props.player.id, trimmed);
    } else {
      input.value = props.player.name;
    }
  };

  return (
    <article
      class={[
        'bg-white rounded-2xl border shadow-sm overflow-hidden flex flex-col transition-all',
        props.isLeader
          ? 'border-amber-400 ring-2 ring-amber-400/25'
          : 'border-slate-200',
      ]}
    >
      {/* Cabecera del Jugador */}
      <div
        class={[
          'px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2',
          props.isLeader ? 'bg-amber-50/80' : 'bg-slate-50',
        ]}
      >
        <div class="flex items-center gap-2 min-w-0 flex-1">
          <Show when={props.isLeader}>
            <span class="text-amber-500 shrink-0" title="Líder actual">
              <CrownIcon class="w-4 h-4" />
            </span>
          </Show>
          <input
            type="text"
            value={props.player.name}
            onChange={handleNameChange}
            maxlength={16}
            aria-label={`Nombre de ${props.player.name}`}
            title="Toca para editar el nombre"
            class="font-bold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-amber-500 focus:outline-none truncate w-full text-base py-0.5"
          />
        </div>

        <div class="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              props.onRequestReset(props.player.id, props.player.name)
            }
            class="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-amber-600 hover:bg-amber-50 active:bg-amber-100 rounded-xl transition cursor-pointer"
            title="Limpiar tablero de este jugador"
            aria-label={`Limpiar tablero de ${props.player.name}`}
          >
            <EraserIcon class="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              props.onRequestRemove(props.player.id, props.player.name)
            }
            class="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 active:bg-rose-100 rounded-xl transition cursor-pointer"
            title="Eliminar jugador"
            aria-label={`Eliminar a ${props.player.name}`}
          >
            <TrashIcon class="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tablero en Cruz (#) + Grandes */}
      <div class="p-3.5 flex-1 flex flex-col justify-between">
        <div class="cacho-grid bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
          <For each={GRID_ORDER}>
            {(catKey, index) => (
              <GridCell
                playerId={props.player.id}
                categoryId={catKey}
                cellIndex={index()}
                value={props.player.scores[catKey]}
                onOpen={props.onOpenCell}
                onScratch={props.onQuickScratch}
              />
            )}
          </For>
        </div>

        <div class="grid grid-cols-2 gap-2.5 mt-3">
          <For each={GRANDE_ORDER}>
            {(catKey) => (
              <GrandeCell
                playerId={props.player.id}
                categoryId={catKey}
                value={props.player.scores[catKey]}
                onOpen={props.onOpenCell}
                onScratch={props.onQuickScratch}
              />
            )}
          </For>
        </div>
      </div>

      {/* Pie con Puntaje Total */}
      <div class="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total
          </span>
          <span class="text-[11px] font-mono-num text-slate-400">
            {stats().filledCount}/11
          </span>
          <Show when={stats().hasDormida}>
            <span class="px-2 py-0.5 text-[10px] font-bold uppercase bg-amber-500 text-slate-950 rounded-full">
              ¡Dormida!
            </span>
          </Show>
          <Show when={stats().isComplete && !stats().hasDormida}>
            <span class="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 rounded-full">
              Completo
            </span>
          </Show>
        </div>
        <span
          class={[
            'font-mono-num text-2xl font-bold tracking-tight',
            props.isLeader ? 'text-amber-400' : 'text-white',
          ]}
        >
          {stats().total}
        </span>
      </div>
    </article>
  );
}
