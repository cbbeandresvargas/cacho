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
import GameSummaryModal from '../components/GameSummaryModal';
import ResetModal from '../components/ResetModal';
import {
  AutoTurnIcon,
  CrownIcon,
  DiceIcon,
  MoonIcon,
  PlusIcon,
  ResetIcon,
  ScreenAwakeIcon,
  SunIcon,
  TrophyIcon,
  UndoIcon,
  UsersIcon,
} from '../components/Icons';
import PlayerBoard from '../components/PlayerBoard';
import ScoreModal, {
  type ActiveScoreSelection,
} from '../components/ScoreModal';
import {
  CATEGORIES,
  calculatePlayerStats,
  clearSavedGameData,
  createDefaultPlayers,
  createEmptyScores,
  createPlayer,
  getGameStatus,
  getRankedStandings,
  loadInitialDarkMode,
  loadPrefs,
  loadRoundHistory,
  loadSavedPlayers,
  saveDarkMode,
  savePlayers,
  savePrefs,
  saveRoundHistory,
  triggerHaptic,
  type CategoryId,
  type CellValue,
  type Player,
  type RoundRecord,
  type UndoEntry,
} from '../game/cacho';

interface ActiveCellTarget {
  playerId: string;
  categoryId: CategoryId;
}

export default function Home() {
  const initialPrefs = loadPrefs();

  const [players, setPlayers] = createStore<Player[]>(loadSavedPlayers());
  const [roundHistory, setRoundHistory] =
    createSignal<RoundRecord[]>(loadRoundHistory());
  const [undoStack, setUndoStack] = createSignal<UndoEntry[]>([]);
  const [newPlayerName, setNewPlayerName] = createSignal('');
  const [showMobileAdd, setShowMobileAdd] = createSignal(false);
  const [focusedPlayerId, setFocusedPlayerId] = createSignal<string | null>(
    null,
  );
  const [activeTarget, setActiveTarget] =
    createSignal<ActiveCellTarget | null>(null);
  const [confirmRequest, setConfirmRequest] =
    createSignal<ConfirmRequest | null>(null);
  const [showSummary, setShowSummary] = createSignal(false);
  const [showResetModal, setShowResetModal] = createSignal(false);

  // Preferencias y tema
  const [isDark, setIsDark] = createSignal(loadInitialDarkMode());
  const [autoAdvance, setAutoAdvance] = createSignal(initialPrefs.autoAdvance);
  const [keepAwake, setKeepAwake] = createSignal(initialPrefs.keepAwake);
  const [wakeLockSupported, setWakeLockSupported] = createSignal(false);

  let mobileInputRef: HTMLInputElement | undefined;
  let desktopInputRef: HTMLInputElement | undefined;

  // Persistir jugadores y puntajes automáticamente
  createEffect(
    () =>
      JSON.stringify(
        players.map((p) => ({
          id: p.id,
          name: p.name,
          wins: p.wins,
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

  // Persistir historial de partidas
  createEffect(
    () => roundHistory(),
    (history) => saveRoundHistory(history),
    { defer: true },
  );

  // Persistir preferencias (auto-turno, pantalla encendida)
  createEffect(
    () => ({ autoAdvance: autoAdvance(), keepAwake: keepAwake() }),
    (prefs) => savePrefs(prefs),
    { defer: true },
  );

  // Sincronizar modo oscuro con <html> y <meta name="theme-color">
  createEffect(
    () => isDark(),
    (dark) => {
      if (typeof document === 'undefined') return;
      document.documentElement.classList.toggle('dark', dark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', dark ? '#0f172a' : '#ffffff');
      }
      saveDarkMode(dark);
    },
  );

  // Mantener pantalla encendida (Screen Wake Lock API)
  createEffect(
    () => keepAwake(),
    (enabled) => {
      if (typeof navigator === 'undefined') return;
      if (!enabled || !('wakeLock' in navigator) || !navigator.wakeLock) return;

      let sentinel: WakeLockSentinel | null = null;
      let disposed = false;

      const requestLock = async () => {
        if (disposed || document.visibilityState !== 'visible') return;
        try {
          sentinel = await navigator.wakeLock.request('screen');
        } catch {
          // El navegador puede rechazar Wake Lock si la batería está muy baja
        }
      };

      const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          void requestLock();
        }
      };

      void requestLock();
      document.addEventListener('visibilitychange', onVisibilityChange);

      return () => {
        disposed = true;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (sentinel && !sentinel.released) {
          void sentinel.release().catch(() => {});
        }
      };
    },
  );

  // Eventos globales (Escape, detección de Wake Lock, registro de Service Worker PWA)
  onSettled(() => {
    setWakeLockSupported(
      typeof navigator !== 'undefined' &&
        'wakeLock' in navigator &&
        Boolean(navigator.wakeLock),
    );

    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignorar errores de registro del service worker
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTarget(null);
        setConfirmRequest(null);
        setShowSummary(false);
        setShowResetModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Estado general de la partida (Dormida o todos completos)
  const gameStatus = createMemo(() => getGameStatus(players));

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

  // Última jugada disponible para deshacer
  const lastUndo = createMemo<UndoEntry | null>(() => {
    const stack = undoStack();
    return stack.length > 0 ? stack[stack.length - 1]! : null;
  });

  // Siguiente jugador en turno (para navegación rápida en vista móvil enfocada)
  const nextFocusedPlayer = createMemo<Player | null>(() => {
    const currentId = focusedPlayerId();
    if (!currentId || players.length < 2) return null;
    const idx = players.findIndex((p) => p.id === currentId);
    if (idx === -1) return null;
    return players[(idx + 1) % players.length] ?? null;
  });

  const applyScoreMutation = (
    playerId: string,
    categoryId: CategoryId,
    value: CellValue,
    allowAutoAdvance: boolean,
  ) => {
    let recordedUndo: UndoEntry | null = null;
    let justFinished = false;
    let isDormidaHit = false;
    let nextPlayerId: string | null = null;

    setPlayers((draft) => {
      const idx = draft.findIndex((p) => p.id === playerId);
      if (idx === -1) return;
      const player = draft[idx]!;
      const previousValue = player.scores[categoryId];
      if (previousValue === value) return;

      const wasFinished = getGameStatus(draft).finished;

      recordedUndo = {
        playerId,
        playerName: player.name,
        categoryId,
        previousValue,
        newValue: value,
      };
      player.scores[categoryId] = value;

      const statusAfter = getGameStatus(draft);
      isDormidaHit =
        value === 100 && (categoryId === 'grande1' || categoryId === 'grande2');
      justFinished = !wasFinished && statusAfter.finished;

      if (allowAutoAdvance && draft.length > 1 && value !== null) {
        nextPlayerId = draft[(idx + 1) % draft.length]?.id ?? null;
      }
    });

    if (recordedUndo) {
      setUndoStack((prev) => [...prev.slice(-19), recordedUndo!]);
      if (isDormidaHit) {
        triggerHaptic('dormida');
      } else if (value === 'X') {
        triggerHaptic('scratch');
      } else {
        triggerHaptic('score');
      }
    }

    if (justFinished) {
      setShowSummary(true);
    } else if (allowAutoAdvance && autoAdvance() && nextPlayerId) {
      setFocusedPlayerId(nextPlayerId);
    }
  };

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
    applyScoreMutation(target.playerId, target.categoryId, value, true);
    setActiveTarget(null);
  };

  const handleQuickScratch = (playerId: string, categoryId: CategoryId) => {
    const player = players.find((p) => p.id === playerId);
    if (!player) return;
    const nextVal: CellValue = player.scores[categoryId] === 'X' ? null : 'X';
    applyScoreMutation(playerId, categoryId, nextVal, false);
  };

  const handleUndo = () => {
    const stack = undoStack();
    if (stack.length === 0) return;
    const entry = stack[stack.length - 1]!;
    setUndoStack((prev) => prev.slice(0, -1));

    setPlayers((draft) => {
      const player = draft.find((p) => p.id === entry.playerId);
      if (player) {
        player.scores[entry.categoryId] = entry.previousValue;
      }
    });
    triggerHaptic('undo');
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

  const handleMovePlayerOrder = (playerId: string, direction: -1 | 1) => {
    setPlayers((draft) => {
      const idx = draft.findIndex((p) => p.id === playerId);
      const targetIdx = idx + direction;
      if (idx === -1 || targetIdx < 0 || targetIdx >= draft.length) return;
      const moved = draft[idx]!;
      draft[idx] = draft[targetIdx]!;
      draft[targetIdx] = moved;
    });
  };

  const resetPlayerScores = (playerId: string) => {
    setPlayers((draft) => {
      const player = draft.find((p) => p.id === playerId);
      if (player) {
        player.scores = createEmptyScores();
      }
    });
    setUndoStack((prev) => prev.filter((u) => u.playerId !== playerId));
  };

  const removePlayer = (playerId: string) => {
    setPlayers((draft) => {
      const idx = draft.findIndex((p) => p.id === playerId);
      if (idx !== -1) draft.splice(idx, 1);
    });
    setUndoStack((prev) => prev.filter((u) => u.playerId !== playerId));
    if (focusedPlayerId() === playerId) {
      setFocusedPlayerId(null);
    }
  };

  const hasHistoryOrWins = createMemo(
    () => roundHistory().length > 0 || players.some((p) => p.wins > 0),
  );

  const resetAllScores = () => {
    setPlayers((draft) => {
      for (const p of draft) {
        p.scores = createEmptyScores();
      }
    });
    setUndoStack([]);
    triggerHaptic('undo');
  };

  const clearAllRecord = () => {
    clearSavedGameData();
    setPlayers(() => createDefaultPlayers());
    setRoundHistory([]);
    setUndoStack([]);
    setFocusedPlayerId(null);
    setShowSummary(false);
    setShowResetModal(false);
    triggerHaptic('scratch');
  };

  const requestClearAllFromSummary = () => {
    setShowSummary(false);
    setConfirmRequest({
      title: 'Borrar todo el registro',
      message:
        '¿Borrar puntajes, victorias, historial y reiniciar la mesa desde cero?',
      confirmLabel: 'Borrar todo',
      onConfirm: clearAllRecord,
    });
  };

  const handleRematch = () => {
    let record: RoundRecord | null = null;
    let firstId: string | null = null;

    setPlayers((draft) => {
      const standings = getRankedStandings(draft);
      const top = standings[0];
      if (top && (top.stats.total > 0 || top.stats.hasDormida)) {
        const winners = standings.filter((s) => s.rank === 1);
        const winnerIds = new Set(winners.map((w) => w.playerId));
        for (const p of draft) {
          if (winnerIds.has(p.id)) {
            p.wins += 1;
          }
        }
        record = {
          id: `r_${Date.now()}`,
          winnerNames: winners.map((w) => w.name),
          topScore: top.stats.total,
          hasDormida: top.stats.hasDormida,
          playedAt: new Date().toISOString(),
        };
      }
      for (const p of draft) {
        p.scores = createEmptyScores();
      }
      firstId = draft[0]?.id ?? null;
    });

    if (record) {
      setRoundHistory((prev) => [record!, ...prev].slice(0, 15));
    }
    setUndoStack([]);
    setShowSummary(false);
    if (focusedPlayerId() !== null && firstId) {
      setFocusedPlayerId(firstId);
    }
    triggerHaptic('score');
  };

  const requestResetAll = () => {
    setShowResetModal(true);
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

  const requestClearHistory = () => {
    setConfirmRequest({
      title: 'Limpiar historial',
      message:
        '¿Borrar el historial de partidas y reiniciar el contador de victorias?',
      confirmLabel: 'Limpiar',
      onConfirm: () => {
        setRoundHistory([]);
        setPlayers((draft) => {
          for (const p of draft) {
            p.wins = 0;
          }
        });
      },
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
    <div class="min-h-dvh flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200">
      <Title>Anotador de Cacho</Title>

      {/* Barra Superior */}
      <header class="bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 shadow-2xs">
        <div class="max-w-7xl mx-auto px-3.5 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
          {/* Identidad */}
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs shrink-0">
              <DiceIcon class="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div class="min-w-0">
              <h1 class="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight truncate">
                <span class="sm:hidden">Cacho</span>
                <span class="hidden sm:inline">Anotador de Cacho</span>
              </h1>
              <p class="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
                Alalay / General
                <span class="hidden md:inline"> • Sin límite de jugadores</span>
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
                class="px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 w-44 transition"
              />
              <button
                type="submit"
                class="px-3.5 py-2 bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-600 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 transition shadow-xs active:scale-95 cursor-pointer"
              >
                <PlusIcon class="w-4 h-4" />
                <span>Añadir</span>
              </button>
            </form>

            <button
              type="button"
              onClick={() => setShowSummary(true)}
              title="Posiciones y resumen"
              aria-label="Posiciones y resumen"
              class={[
                'w-10 h-10 flex items-center justify-center border rounded-xl transition cursor-pointer',
                gameStatus().finished
                  ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/15 border-slate-200 dark:border-slate-700',
              ]}
            >
              <TrophyIcon class="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              title={isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={
                isDark() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              class="w-10 h-10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl transition cursor-pointer"
            >
              <Show when={isDark()} fallback={<MoonIcon class="w-5 h-5" />}>
                <SunIcon class="w-5 h-5 text-amber-400" />
              </Show>
            </button>

            <button
              type="button"
              onClick={requestResetAll}
              title="Reiniciar partida o borrar registro"
              aria-label="Reiniciar puntajes de todos"
              class="w-10 h-10 flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 border border-slate-200 dark:border-slate-700 rounded-xl transition cursor-pointer"
            >
              <ResetIcon class="w-5 h-5" />
            </button>
          </div>

          {/* Controles Móvil */}
          <div class="flex sm:hidden items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowSummary(true)}
              title="Posiciones y resumen"
              aria-label="Posiciones y resumen"
              class={[
                'w-9 h-9 flex items-center justify-center border rounded-xl transition active:scale-95 cursor-pointer',
                gameStatus().finished
                  ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 active:bg-slate-100 dark:active:bg-slate-800',
              ]}
            >
              <TrophyIcon class="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              title={isDark() ? 'Modo claro' : 'Modo oscuro'}
              aria-label={isDark() ? 'Modo claro' : 'Modo oscuro'}
              class="w-9 h-9 flex items-center justify-center text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 active:bg-slate-100 dark:active:bg-slate-800 rounded-xl transition active:scale-95 cursor-pointer"
            >
              <Show when={isDark()} fallback={<MoonIcon class="w-4 h-4" />}>
                <SunIcon class="w-4 h-4 text-amber-400" />
              </Show>
            </button>

            <button
              type="button"
              onClick={toggleMobileAdd}
              class={[
                'h-9 px-2.5 text-xs font-bold rounded-xl flex items-center gap-1 transition active:scale-95 cursor-pointer',
                showMobileAdd()
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-slate-900 dark:bg-amber-500 text-white shadow-xs',
              ]}
            >
              <PlusIcon class="w-3.5 h-3.5" />
              <span>Jugador</span>
            </button>

            <button
              type="button"
              onClick={requestResetAll}
              title="Reiniciar partida o borrar registro"
              aria-label="Reiniciar puntajes de todos"
              class="w-9 h-9 flex items-center justify-center text-slate-500 dark:text-slate-400 active:text-rose-600 active:bg-rose-50 dark:active:bg-rose-500/15 border border-slate-200 dark:border-slate-700 rounded-xl transition cursor-pointer"
            >
              <ResetIcon class="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra desplegable para añadir jugador en móvil (o automática si no hay jugadores) */}
        <Show when={showMobileAdd() || players.length === 0}>
          <div class="sm:hidden px-3.5 pb-3 pt-1 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
            <form onSubmit={handleAddPlayer} class="flex items-center gap-2">
              <input
                ref={mobileInputRef}
                type="text"
                value={newPlayerName()}
                onInput={(e) => setNewPlayerName(e.currentTarget.value)}
                placeholder="Nombre del jugador..."
                maxlength={16}
                required
                class="flex-1 min-w-0 px-3.5 py-2.5 text-base bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
              />
              <button
                type="submit"
                class="px-4 py-2.5 bg-slate-900 dark:bg-amber-500 active:bg-slate-800 text-white text-sm font-bold rounded-xl flex items-center gap-1.5 shadow-xs active:scale-95 shrink-0 cursor-pointer"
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
            class="sm:hidden border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
          >
            <button
              type="button"
              onClick={() => setFocusedPlayerId(null)}
              class={[
                'px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition shrink-0 cursor-pointer',
                focusedPlayerId() === null
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-2xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 active:bg-slate-200 dark:active:bg-slate-700',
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
                          ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200'
                          : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-700 dark:text-slate-200 active:bg-slate-200 dark:active:bg-slate-700',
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
                          : 'bg-white/80 dark:bg-slate-900/80 text-slate-800 dark:text-slate-100',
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
      <main class="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-4 py-3.5 sm:py-6 pb-safe">
        {/* Barra rápida de utilidades (Deshacer, Auto-turno, Pantalla encendida, Fin de partida) */}
        <Show when={players.length > 0}>
          <div class="mb-3.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <Show when={gameStatus().finished}>
              <button
                type="button"
                onClick={() => setShowSummary(true)}
                class="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs shrink-0 transition active:scale-95 cursor-pointer"
              >
                <TrophyIcon class="w-3.5 h-3.5" />
                <span>Ver podio / Revancha</span>
              </button>
            </Show>

            <Show when={lastUndo()}>
              {(entry) => (
                <button
                  type="button"
                  onClick={handleUndo}
                  class="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-2xs shrink-0 transition active:scale-95 cursor-pointer"
                >
                  <UndoIcon class="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>
                    Deshacer {CATEGORIES[entry().categoryId].label} (
                    {entry().playerName})
                  </span>
                </button>
              )}
            </Show>

            <Show when={players.length > 1}>
              <button
                type="button"
                onClick={() => setAutoAdvance((v) => !v)}
                aria-pressed={autoAdvance() ? 'true' : 'false'}
                title="Avanzar automáticamente al siguiente jugador tras anotar (móvil)"
                class={[
                  'sm:hidden px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition active:scale-95 cursor-pointer',
                  autoAdvance()
                    ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/50 text-amber-800 dark:text-amber-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400',
                ]}
              >
                <AutoTurnIcon class="w-3.5 h-3.5" />
                <span>Auto-turno: {autoAdvance() ? 'Sí' : 'No'}</span>
              </button>
            </Show>

            <Show when={wakeLockSupported()}>
              <button
                type="button"
                onClick={() => setKeepAwake((v) => !v)}
                aria-pressed={keepAwake() ? 'true' : 'false'}
                title="Evitar que la pantalla se apague mientras juegan"
                class={[
                  'px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition active:scale-95 cursor-pointer',
                  keepAwake()
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/50 text-emerald-800 dark:text-emerald-300'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400',
                ]}
              >
                <ScreenAwakeIcon class="w-3.5 h-3.5" />
                <span>Pantalla fija: {keepAwake() ? 'On' : 'Off'}</span>
              </button>
            </Show>
          </div>
        </Show>

        <Show
          when={players.length > 0}
          fallback={
            <div class="flex flex-col items-center justify-center py-16 sm:py-20 text-center">
              <div class="w-16 h-16 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 rounded-2xl flex items-center justify-center mb-4">
                <UsersIcon class="w-9 h-9" />
              </div>
              <h2 class="text-lg font-bold text-slate-700 dark:text-slate-200">
                No hay jugadores en la mesa
              </h2>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                Escribe un nombre arriba y presiona &quot;Añadir&quot; para
                empezar a anotar la partida.
              </p>
            </div>
          }
        >
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
            <For each={players}>
              {(player, index) => {
                const hiddenOnMobile = createMemo(
                  () =>
                    focusedPlayerId() !== null &&
                    focusedPlayerId() !== player.id,
                );

                return (
                  <div class={hiddenOnMobile() ? 'hidden sm:block' : 'block'}>
                    <PlayerBoard
                      player={player}
                      playerIndex={index()}
                      totalPlayers={players.length}
                      isLeader={isPlayerLeader(player)}
                      onOpenCell={handleOpenCell}
                      onQuickScratch={handleQuickScratch}
                      onRename={handleRenamePlayer}
                      onMoveOrder={handleMovePlayerOrder}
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
                  class="flex-1 py-3 px-4 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 active:bg-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xs text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 transition active:scale-[0.99] cursor-pointer"
                >
                  <span>Siguiente turno:</span>
                  <span class="text-amber-600 dark:text-amber-400 truncate max-w-36">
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

      {/* Modal de resumen de partida, podio, victorias y revancha */}
      <GameSummaryModal
        open={showSummary()}
        players={players}
        gameStatus={gameStatus()}
        history={roundHistory()}
        onRematch={handleRematch}
        onClearHistory={requestClearHistory}
        onClearAllRecord={requestClearAllFromSummary}
        onClose={() => setShowSummary(false)}
      />

      {/* Modal de reinicio (solo puntajes o borrar todo el registro) */}
      <ResetModal
        open={showResetModal()}
        hasPlayers={players.length > 0}
        hasHistoryOrWins={hasHistoryOrWins()}
        onResetScores={resetAllScores}
        onClearAllRecord={clearAllRecord}
        onClose={() => setShowResetModal(false)}
      />

      {/* Modal de confirmación */}
      <ConfirmModal
        request={confirmRequest()}
        onClose={() => setConfirmRequest(null)}
      />
    </div>
  );
}
