import {
  CATEGORIES,
  type CategoryId,
  type NumericCategory,
  type Player,
  type PlayerScores,
  type SpecialCategory,
  type SpecialCategoryId,
} from './cacho';

/** Tiros por turno (el primero cuenta). */
export const MAX_ROLLS = 2;
/** Dados que se pueden dar vuelta (x -> 7 - x) tras el último tiro. */
export const MAX_FLIPS = 2;

export type DeManoKind = SpecialCategoryId | 'grande';

export function countFaces(dice: readonly number[]): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) if (d >= 1 && d <= 6) counts[d]! += 1;
  return counts;
}

export function isComplete(dice: readonly number[]): boolean {
  return dice.length === 5 && dice.every((d) => d >= 1 && d <= 6);
}

/** Jugada especial que forman los dados (null si ninguna). */
export function detectCombo(dice: readonly number[]): DeManoKind | null {
  if (!isComplete(dice)) return null;
  const c = countFaces(dice);
  const counts = c.slice(1);
  if (counts.includes(5)) return 'grande';
  if (counts.includes(4)) return 'poker';
  if (counts.includes(3) && counts.includes(2)) return 'full';
  const sorted = [...dice].sort((a, b) => a - b).join('');
  if (sorted === '12345' || sorted === '23456' || sorted === '13456') {
    return 'escalera';
  }
  return null;
}

/**
 * Regla: si en el primer tiro sale una jugada de mano que ya tienes anotada
 * de mano, vuelves a tener todos tus tiros. Si la anotaste normal, no.
 */
export function grantsFreshRolls(
  dice: readonly number[],
  scores: PlayerScores,
): boolean {
  const combo = detectCombo(dice);
  if (!combo || combo === 'grande') return false;
  const cat = CATEGORIES[combo] as SpecialCategory;
  const deMano = cat.options[1]?.val;
  return scores[combo] === deMano;
}

export interface Suggestion {
  categoryId: CategoryId;
  label: string;
  points: number;
  note?: string;
}

export function suggestScores(
  dice: readonly number[],
  scores: PlayerScores,
  rollNumber: number,
): Suggestion[] {
  if (!isComplete(dice)) return [];
  const deMano = rollNumber === 1;
  const counts = countFaces(dice);
  const out: Suggestion[] = [];

  for (const id of Object.keys(CATEGORIES) as CategoryId[]) {
    if (scores[id] !== null) continue;
    const cat = CATEGORIES[id];
    if (cat.type === 'num') {
      const n = counts[(cat as NumericCategory).dieValue]!;
      if (n > 0) {
        out.push({ categoryId: id, label: cat.label, points: n * (cat as NumericCategory).dieValue, note: `${n} dado${n > 1 ? 's' : ''}` });
      }
    }
  }

  const combo = detectCombo(dice);
  if (combo && combo !== 'grande') {
    const cat = CATEGORIES[combo] as SpecialCategory;
    if (scores[combo] === null) {
      out.push({
        categoryId: combo,
        label: cat.label,
        points: cat.options[deMano ? 1 : 0]!.val,
        note: deMano ? 'de mano' : undefined,
      });
    }
  }
  if (combo === 'grande') {
    for (const id of ['grande1', 'grande2'] as const) {
      if (scores[id] === null) {
        out.push({
          categoryId: id,
          label: CATEGORIES[id].label,
          points: deMano ? 100 : 50,
          note: deMano ? 'Dormida (de mano)' : undefined,
        });
        break;
      }
    }
  }
  return out.sort((a, b) => b.points - a.points);
}

export function playerScoresOf(players: readonly Player[], id: string | null) {
  return (players.find((p) => p.id === id) ?? players[0])?.scores ?? null;
}
