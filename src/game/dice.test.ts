import { describe, expect, it } from 'vitest';
import { createEmptyScores } from './cacho';
import { detectCombo, grantsFreshRolls, suggestScores } from './dice';

describe('dice', () => {
  it('detecta jugadas', () => {
    expect(detectCombo([1, 2, 3, 4, 5])).toBe('escalera');
    expect(detectCombo([3, 3, 3, 2, 2])).toBe('full');
    expect(detectCombo([4, 4, 4, 4, 1])).toBe('poker');
    expect(detectCombo([6, 6, 6, 6, 6])).toBe('grande');
    expect(detectCombo([1, 1, 2, 3, 4])).toBeNull();
  });

  it('da tiros otra vez solo si ya está anotada de mano', () => {
    const s = createEmptyScores();
    expect(grantsFreshRolls([1, 2, 3, 4, 5], s)).toBe(false);
    s.escalera = 20;
    expect(grantsFreshRolls([1, 2, 3, 4, 5], s)).toBe(false);
    s.escalera = 25;
    expect(grantsFreshRolls([1, 2, 3, 4, 5], s)).toBe(true);
  });

  it('sugiere puntaje de mano en el primer tiro', () => {
    const s = createEmptyScores();
    const first = suggestScores([2, 3, 4, 5, 6], s, 1);
    expect(first.find((x) => x.categoryId === 'escalera')?.points).toBe(25);
    const second = suggestScores([2, 3, 4, 5, 6], s, 2);
    expect(second.find((x) => x.categoryId === 'escalera')?.points).toBe(20);
  });
});
