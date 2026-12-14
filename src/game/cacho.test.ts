import { describe, expect, test } from 'vitest';
import {
  ALL_CATEGORY_IDS,
  calculatePlayerStats,
  createEmptyScores,
} from './cacho';

describe('cacho scoring logic', () => {
  test('empty board starts at 0 with 0 filled', () => {
    const stats = calculatePlayerStats(createEmptyScores());
    expect(stats).toEqual({
      total: 0,
      hasDormida: false,
      filledCount: 0,
      isComplete: false,
    });
  });

  test('sums numeric and special scores and ignores scratched cells', () => {
    const scores = createEmptyScores();
    scores.balas = 4;
    scores.escalera = 25;
    scores.full = 'X';
    scores.senas = 18;
    scores.grande1 = 50;

    const stats = calculatePlayerStats(scores);
    expect(stats.total).toBe(97);
    expect(stats.filledCount).toBe(5);
    expect(stats.hasDormida).toBe(false);
    expect(stats.isComplete).toBe(false);
  });

  test('detects Dormida when Grande is 100 and marks complete when all 11 filled', () => {
    const scores = createEmptyScores();
    for (const id of ALL_CATEGORY_IDS) {
      scores[id] = 'X';
    }
    scores.grande2 = 100;

    const stats = calculatePlayerStats(scores);
    expect(stats.total).toBe(100);
    expect(stats.hasDormida).toBe(true);
    expect(stats.filledCount).toBe(11);
    expect(stats.isComplete).toBe(true);
  });
});
