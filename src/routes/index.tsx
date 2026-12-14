import { Title } from '@solidjs/meta';
import {
  createEffect,
  createMemo,
  createSignal,
  createStore,
  For,
  onSettled,
  Show,
} from 'solid-js';
import ConfirmModal, { type ConfirmRequest } from '../components/ConfirmModal';
import {
  CrownIcon,
  DiceIcon,
  PlusIcon,
  ResetIcon,
  UsersIcon,
} from '../components/Icons';
import PlayerBoard from '../components/PlayerBoard';
import ScoreModal, {
  type ActiveScoreSelection,
} from '../components/ScoreModal';
import {
  calculatePlayerStats,
  createEmptyScores,
  createPlayer,
  loadSavedPlayers,
  savePlayers,
  type CategoryId,
  type CellValue,
  type Player,
} from '../game/cacho';

interface ActiveCellTarget {
  playerId: string;
  categoryId: CategoryId;
}

export default function Home() {
  const [players, setPlayers] = createStore<Player[]>(loadSavedPlayers());
  const [newPlayerName, setNewPlayerName] = createSignal('');
  const [showMobileAdd, setShowMobileAdd] = createSignal(false);
  const [focusedPlayerId, setFocusedPlayerId] = createSignal<string | null>(
    null,
  );
  const [activeTarget, setActiveTarget] =
    createSignal<ActiveCellTarget | null>(null);
  const [confirmRequest, setConfirmRequest] =
    createSignal<ConfirmRequest | null>(null);

  let mobileInputRef: HTMLInputElement | undefined;
  let desktopInputRef: HTMLInputElement | undefined;

  // Persistir partida automáticamente en localStorage
  createEffect(
    () =>
      JSON.stringify(
        players.map((p) => ({
          id: p.id,
          name: p.name,
          scores: { ...p.scores },
        })),
      ),
    (serialized) => {
      try {
        savePlayers(JSON.parse(serialized) as Player[]);
      } catch {
        // Ignorar errores de almacenamiento
      }
    },
    { defer: true },
  );

  // Tecla Escape para cerrar modales
  onSettled(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTarget(null);
        setConfirmRequest(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Puntaje máximo para destacar al líder
  const maxScore = createMemo(() => {
    let best = 0;
    for (const p of players) {
      const { total } = calculatePlayerStats(p.scores);
      if (total > best) best = total;
    }
    return best;
  });

  const isPlayerLeader = (player: Player) => {
    const best = maxScore();
    return best > 0 && calculatePlayerStats(player.scores).total === best;
  };

  // Selección activa para el modal de puntaje
  const activeSelection = createMemo<ActiveScoreSelection | null>(() => {
    const target = activeTarget();
    if (!target) return null;
    const player = players.find((p) => p.id === target.playerId);
    if (!player) return null;
    return { player, categoryId: target.categoryId };
  });

  // Siguiente jugador en turno (para navegación rápida en vista móvil enfocada)
  const nextFocusedPlayer = createMemo<Player | null>(() => {
    const currentId = focusedPlayerId();
    if (!currentId || players.length < 2) return null;
    const idx = players.findIndex((p) => p.id === currentId);
    if (idx === -1) return null;
    return players[(idx + 1) % players.length] ?? null;
  });

  const handleAddPlayer = (e: SubmitEvent) => {
    e.preventDefault();
    const clean = newPlayerName().trim();
    if (!clean) return;

    const created = createPlayer(clean);
    setPlayers((draft) => {
      draft.push(created);
    });
    setNewPlayerName('');

    if (showMobileAdd()) {
      mobileInputRef?.focus();
    } else {
      desktopInputRef?.focus();
    }
  };

  const handleOpenCell = (playerId: string, categoryId: CategoryId) => {
    setActiveTarget({ playerId, categoryId });
  };

  const handleSelectScore = (value: CellValue) => {
    const target = activeTarget();
    if (!target) return;

    setPlayers((draft) => {
      const player = draft.find((p) => p.id === target.playerId);
      if (player) {
        player.scores[target.categoryId] = value;
      }
    });
    setActiveTarget(null);
  };

  const handleQuickScratch = (playerId: string, categoryId: CategoryId) => {
    setPlayers((draft) => {
      const player = draft.find((p) => p.id === playerId);
      if (player) {
        player.scores[categoryId] =
          player.scores[categoryId] === 'X' ? null : 'X';
      }
    });
  };

  const handleRenamePlayer = (playerId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setPlayers((draft) => {
      const player = draft.find((p) => p.id === playerId);
      if (player) {
        player.name = trimmed;
      }
    });
  };

  const resetPlayerScores = (playerId: string) => {
    setPlayers((draft) => {
      const player = draft.find((p) => p.id === playerId);
      if (player) {
        player.scores = createEmptyScores();
      }
    });
  };

  const removePlayer = (playerId: string) => {
    setPlayers((draft) => {
      const idx = draft.findIndex((p) => p.id === playerId);
      if (idx !== -1) draft.splice(idx, 1);
    });
    if (focusedPlayerId() === playerId) {
      setFocusedPlayerId(null);
    }
  };

  const resetAllScores = () => {
    setPlayers((draft) => {
      for (const p of draft) {
        p.scores = createEmptyScores();
      }
    });
  };

  const requestResetAll = () => {
    if (players.length === 0) return;
    setConfirmRequest({
      title: 'Reiniciar partida',
      message: '¿Deseas poner en blanco los tableros de todos los jugadores?',
      confirmLabel: 'Reiniciar',
      onConfirm: resetAllScores,
    });
  };

  const requestResetPlayer = (playerId: string, playerName: string) => {
    setConfirmRequest({
      title: 'Reiniciar tablero',
      message: `¿Borrar los puntos de ${playerName}?`,
      confirmLabel: 'Borrar',
      onConfirm: () => resetPlayerScores(playerId),
    });
  };

  const requestRemovePlayer = (playerId: string, playerName: string) => {
    setConfirmRequest({
      title: 'Eliminar jugador',
      message: `¿Quitar a ${playerName} de la partida?`,
      confirmLabel: 'Eliminar',
      onConfirm: () => removePlayer(playerId),
    });
  };

  const toggleMobileAdd = () => {
    const next = !showMobileAdd();
    setShowMobileAdd(next);
    if (next) {
      queueMicrotask(() => mobileInputRef?.focus());
    }
  };

  return (
    <div class="min-h-dvh flex flex-col bg-slate-100 text-slate-800">
      <Title>Anotador de Cacho</Title>

      {/* Barra Superior */}
      <header class="bg-white/95 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-20 shadow-2xs">
        <div class="max-w-7xl mx-auto px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5">
          {/* Identidad */}
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <DiceIcon class="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div class="min-w-0">
              <h1 class="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 leading-tight truncate">
                Anotador de Cacho
              </h1>
              <p class="text-[11px] sm:text-xs text-slate-500 font-medium truncate">
                Alalay / General
                <span class="hidden sm:inline"> • Sin límite de jugadores</span>
              </p>
            </div>
          </div>

          {/* Controles Desktop */}
          <div class="hidden sm:flex items-center gap-2">
            <form onSubmit={handleAddPlayer} class="flex items-center gap-1.5">
              <input
                ref={desktopInputRef}
                type="text"
                value={newPlayerName()}
                onInput={(e) => setNewPlayerName(e.currentTarget.value)}
                placeholder="Nombre del jugador..."
                maxlength={16}
                required
                class="px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 w-44 transition"
              />
              <button
                type="submit"
                class="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 transition shadow-xs active:scale-95 cursor-pointer"
              >
                <PlusIcon class="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </form>

            <button
              type="button"
              onClick={requestResetAll}
              disabled={players.length === 0}
              title="Reiniciar puntajes de todos"
              aria-label="Reiniciar puntajes de todos"
              class="w-10 h-10 flex items-center justify-center text-slate-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 border border-slate-200 rounded-xl transition cursor-pointer"
            >
              <ResetIcon class="w-5 h-5" />
            </button>
          </div>

          {/* Controles Móvil */}
          <div class="flex sm:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleMobileAdd}
              class={[
                'h-9 px-3 text-xs font-bold rounded-xl flex items-center gap-1 transition active:scale-95 cursor-pointer',
                showMobileAdd()
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-slate-900 text-white shadow-xs',
              ]}
            >
              <PlusIcon class="w-3.5 h-3.5" />
              <span>Jugador</span>
            </button>
            <button
              type="button"
              onClick={requestResetAll}
              disabled={players.length === 0}
              title="Reiniciar puntajes de todos"
              aria-label="Reiniciar puntajes de todos"
              class="w-9 h-9 flex items-center justify-center text-slate-500 hover:text-rose-600 active:bg-rose-50 disabled:opacity-40 border border-slate-200 rounded-xl transition cursor-pointer"
            >
              <ResetIcon class="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra desplegable para añadir jugador en móvil (o automática si no hay jugadores) */}
        <Show when={showMobileAdd() || players.length === 0}>
          <div class="sm:hidden px-3.5 pb-3 pt-1 border-t border-slate-100 bg-slate-50/70">
            <form onSubmit={handleAddPlayer} class="flex items-center gap-2">
              <input
                ref={mobileInputRef}
                type="text"
                value={newPlayerName()}
                onInput={(e) => setNewPlayerName(e.currentTarget.value)}
                placeholder="Nombre del jugador..."
                maxlength={16}
                required
                class="flex-1 min-w-0 px-3.5 py-2.5 text-base bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
              <button
                type="submit"
                class="px-4 py-2.5 bg-slate-900 active:bg-slate-800 text-white text-sm font-bold rounded-xl flex items-center gap-1.5 shadow-xs active:scale-95 shrink-0 cursor-pointer"
              >
                <PlusIcon class="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </form>
          </div>
        </Show>

        {/* Selector rápido de jugadores en móvil (1 toque para enfocar un tablero) */}
        <Show when={players.length > 1}>
          <nav
            aria-label="Cambiar de jugador"
            class="sm:hidden border-t border-slate-100 bg-white px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setFocusedPlayerId(null)}
              class={[
                'px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition shrink-0 cursor-pointer',
                focusedPlayerId() === null
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 active:bg-slate-200',
              ]}
            >
              Todos ({players.length})
            </button>

            <For each={players}>
              {(player) => {
                const stats = createMemo(() =>
                  calculatePlayerStats(player.scores),
                );
                const isSelected = createMemo(
                  () => focusedPlayerId() === player.id,
                );
                const leader = createMemo(() => isPlayerLeader(player));

                return (
                  <button
                    type="button"
                    onClick={() =>
                      setFocusedPlayerId(isSelected() ? null : player.id)
                    }
                    class={[
                      'px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 transition shrink-0 cursor-pointer border',
                      isSelected()
                        ? 'bg-amber-500 border-amber-600 text-white shadow-2xs'
                        : leader()
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-slate-100 border-transparent text-slate-700 active:bg-slate-200',
                    ]}
                  >
                    <Show when={leader()}>
                      <CrownIcon
                        class={
                          isSelected()
                            ? 'w-3.5 h-3.5 text-white'
                            : 'w-3.5 h-3.5 text-amber-500'
                        }
                      />
                    </Show>
                    <span class="max-w-24 truncate">{player.name}</span>
                    <span
                      class={[
                        'font-mono-num text-[11px] font-bold px-1.5 py-0.2 rounded-full',
                        isSelected()
                          ? 'bg-amber-600/80 text-white'
                          : 'bg-white/80 text-slate-800',
                      ]}
                    >
                      {stats().total}
                    </span>
                  </button>
                );
              }}
            </For>
          </nav>
        </Show>
      </header>

      {/* Contenedor Principal de Tableros */}
      <main class="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-4 py-4 sm:py-6 pb-safe">
        <Show
          when={players.length > 0}
          fallback={
            <div class="flex flex-col items-center justify-center py-16 sm:py-20 text-center">
              <div class="w-16 h-16 bg-slate-200 text-slate-400 rounded-2xl flex items-center justify-center mb-4">
                <UsersIcon class="w-9 h-9" />
              </div>
              <h2 class="text-lg font-bold text-slate-700">
                No hay jugadores en la mesa
              </h2>
              <p class="text-sm text-slate-500 mt-1 max-w-xs">
                Escribe un nombre arriba y presiona &quot;Añadir&quot; para
                empezar a anotar la partida.
              </p>
            </div>
          }
        >
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            <For each={players}>
              {(player) => {
                const hiddenOnMobile = createMemo(
                  () =>
                    focusedPlayerId() !== null &&
                    focusedPlayerId() !== player.id,
                );

                return (
                  <div class={hiddenOnMobile() ? 'hidden sm:block' : 'block'}>
                    <PlayerBoard
                      player={player}
                      isLeader={isPlayerLeader(player)}
                      onOpenCell={handleOpenCell}
                      onQuickScratch={handleQuickScratch}
                      onRename={handleRenamePlayer}
                      onRequestReset={requestResetPlayer}
                      onRequestRemove={requestRemovePlayer}
                    />
                  </div>
                );
              }}
            </For>
          </div>

          {/* Botón de siguiente turno en móvil cuando hay un jugador enfocado */}
          <Show when={nextFocusedPlayer()}>
            {(nextPlayer) => (
              <div class="sm:hidden mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFocusedPlayerId(nextPlayer().id)}
                  class="flex-1 py-3 px-4 bg-white hover:bg-slate-50 active:bg-slate-100 border border-slate-200 rounded-2xl shadow-2xs text-sm font-bold text-slate-800 flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
                >
                  <span>Siguiente turno:</span>
                  <span class="text-amber-600 truncate max-w-36">
                    {nextPlayer().name}
                  </span>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
          </Show>
        </Show>
      </main>

      {/* Modal / Bottom Sheet para elegir puntaje */}
      <ScoreModal
        selection={activeSelection()}
        onSelect={handleSelectScore}
        onClose={() => setActiveTarget(null)}
      />

      {/* Modal de confirmación */}
      <ConfirmModal
        request={confirmRequest()}
        onClose={() => setConfirmRequest(null)}
      />
    </div>
  );
}
