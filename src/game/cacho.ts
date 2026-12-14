export type NumericCategoryId =
  | 'balas'
  | 'cuadras'
  | 'tontos'
  | 'quinas'
  | 'trenes'
  | 'senas';

export type SpecialCategoryId = 'escalera' | 'full' | 'poker';
export type GrandeCategoryId = 'grande1' | 'grande2';
export type CategoryId = NumericCategoryId | SpecialCategoryId | GrandeCategoryId;

export type CellValue = number | 'X' | null;
export type PlayerScores = Record<CategoryId, CellValue>;

export interface Player {
  id: string;
  name: string;
  scores: PlayerScores;
}

export interface SpecialOption {
  val: number;
  label: string;
}

export interface NumericCategory {
  id: NumericCategoryId;
  label: string;
  sub: string;
  dieValue: number;
  options: readonly number[];
  type: 'num';
}

export interface SpecialCategory {
  id: SpecialCategoryId | GrandeCategoryId;
  label: string;
  sub: string;
  options: readonly SpecialOption[];
  type: 'special' | 'grande';
}

export type CategoryConfig = NumericCategory | SpecialCategory;

export const CATEGORIES: Record<CategoryId, CategoryConfig> = {
  balas: {
    id: 'balas',
    label: 'Balas',
    sub: '1',
    dieValue: 1,
    options: [1, 2, 3, 4, 5],
    type: 'num',
  },
  escalera: {
    id: 'escalera',
    label: 'Escalera',
    sub: '20 / 25',
    options: [
      { val: 20, label: '20 (Normal)' },
      { val: 25, label: '25 (De mano)' },
    ],
    type: 'special',
  },
  cuadras: {
    id: 'cuadras',
    label: 'Cuadras',
    sub: '4',
    dieValue: 4,
    options: [4, 8, 12, 16, 20],
    type: 'num',
  },
  tontos: {
    id: 'tontos',
    label: 'Tontos',
    sub: '2',
    dieValue: 2,
    options: [2, 4, 6, 8, 10],
    type: 'num',
  },
  full: {
    id: 'full',
    label: 'Full',
    sub: '30 / 35',
    options: [
      { val: 30, label: '30 (Normal)' },
      { val: 35, label: '35 (De mano)' },
    ],
    type: 'special',
  },
  quinas: {
    id: 'quinas',
    label: 'Quinas',
    sub: '5',
    dieValue: 5,
    options: [5, 10, 15, 20, 25],
    type: 'num',
  },
  trenes: {
    id: 'trenes',
    label: 'Trenes',
    sub: '3',
    dieValue: 3,
    options: [3, 6, 9, 12, 15],
    type: 'num',
  },
  poker: {
    id: 'poker',
    label: 'Poker',
    sub: '40 / 45',
    options: [
      { val: 40, label: '40 (Normal)' },
      { val: 45, label: '45 (De mano)' },
    ],
    type: 'special',
  },
  senas: {
    id: 'senas',
    label: 'Senas',
    sub: '6',
    dieValue: 6,
    options: [6, 12, 18, 24, 30],
    type: 'num',
  },
  grande1: {
    id: 'grande1',
    label: '1ª Grande',
    sub: '50 / Dormida',
    options: [
      { val: 50, label: '50 pts' },
      { val: 100, label: 'Dormida (Ganador)' },
    ],
    type: 'grande',
  },
  grande2: {
    id: 'grande2',
    label: '2ª Grande',
    sub: '50 / Dormida',
    options: [
      { val: 50, label: '50 pts' },
      { val: 100, label: 'Dormida (Ganador)' },
    ],
    type: 'grande',
  },
};

export const GRID_ORDER: readonly (NumericCategoryId | SpecialCategoryId)[] = [
  'balas',
  'escalera',
  'cuadras',
  'tontos',
  'full',
  'quinas',
  'trenes',
  'poker',
  'senas',
];

export const GRANDE_ORDER: readonly GrandeCategoryId[] = ['grande1', 'grande2'];

export const ALL_CATEGORY_IDS: readonly CategoryId[] = [
  ...GRID_ORDER,
  ...GRANDE_ORDER,
];

export function createEmptyScores(): PlayerScores {
  return {
    balas: null,
    escalera: null,
    cuadras: null,
    tontos: null,
    full: null,
    quinas: null,
    trenes: null,
    poker: null,
    senas: null,
    grande1: null,
    grande2: null,
  };
}

let idCounter = 0;

export function createPlayer(name: string): Player {
  idCounter += 1;
  return {
    id: `p_${Date.now()}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    scores: createEmptyScores(),
  };
}

export function createDefaultPlayers(): Player[] {
  return [createPlayer('Jugador 1'), createPlayer('Jugador 2')];
}

export interface PlayerStats {
  total: number;
  hasDormida: boolean;
  filledCount: number;
  isComplete: boolean;
}

export function calculatePlayerStats(scores: PlayerScores): PlayerStats {
  let total = 0;
  let hasDormida = false;
  let filledCount = 0;

  for (const key of ALL_CATEGORY_IDS) {
    const val = scores[key];
    if (val !== null) {
      filledCount += 1;
      if (typeof val === 'number') {
        if (val === 100 && (key === 'grande1' || key === 'grande2')) {
          hasDormida = true;
        }
        total += val;
      }
    }
  }

  return {
    total,
    hasDormida,
    filledCount,
    isComplete: filledCount === ALL_CATEGORY_IDS.length,
  };
}

const STORAGE_KEY = 'cacho_tablero_players_v1';

function isValidCellValue(value: unknown): value is CellValue {
  return value === null || value === 'X' || (typeof value === 'number' && Number.isFinite(value));
}

export function loadSavedPlayers(): Player[] {
  if (typeof window === 'undefined') {
    return createDefaultPlayers();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultPlayers();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createDefaultPlayers();

    const sanitized: Player[] = [];
    for (const item of parsed) {
      if (
        item &&
        typeof item === 'object' &&
        typeof (item as Player).id === 'string' &&
        typeof (item as Player).name === 'string'
      ) {
        const rawScores = (item as Player).scores as Partial<Record<CategoryId, unknown>> | undefined;
        const scores = createEmptyScores();
        if (rawScores && typeof rawScores === 'object') {
          for (const key of ALL_CATEGORY_IDS) {
            const val = rawScores[key];
            if (isValidCellValue(val)) {
              scores[key] = val;
            }
          }
        }
        sanitized.push({
          id: (item as Player).id,
          name: (item as Player).name.slice(0, 16) || 'Jugador',
          scores,
        });
      }
    }
    return sanitized;
  } catch {
    return createDefaultPlayers();
  }
}

export function savePlayers(players: Player[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(players));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
