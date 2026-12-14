import { describe, expect, test } from 'vitest';
import {
  ALL_CATEGORY_IDS,
  calculatePlayerStats,
  createEmptyScores,
  createPlayer,
  getGameStatus,
  getRankedStandings,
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

  test('ranks standings with Dormida priority and tie-aware ranks', () => {
    const p1 = createPlayer('Ana');
    p1.scores.poker = 45;
    p1.scores.full = 35; // 80

    const p2 = createPlayer('Luis');
    p2.scores.grande1 = 100; // Dormida -> 1st

    const p3 = createPlayer('Sofi');
    p3.scores.poker = 40;
    p3.scores.full = 40; // 80 -> tied with Ana for 2nd

    const standings = getRankedStandings([p1, p2, p3]);
    expect(standings.map((s) => [s.name, s.rank, s.diffFromTop])).toEqual([
      ['Luis', 1, 0],
      ['Ana', 2, -20],
      ['Sofi', 2, -20],
    ]);
  });

  test('detects game completion via dormida or all boards full', () => {
    const p1 = createPlayer('A');
    const p2 = createPlayer('B');
    expect(getGameStatus([p1, p2])).toEqual({ finished: false, reason: null });

    p1.scores.grande1 = 100;
    expect(getGameStatus([p1, p2])).toEqual({
      finished: true,
      reason: 'dormida',
    });

    p1.scores.grande1 = 50;
    for (const id of ALL_CATEGORY_IDS) {
      p1.scores[id] = 'X';
      p2.scores[id] = 'X';
    }
    expect(getGameStatus([p1, p2])).toEqual({
      finished: true,
      reason: 'complete',
    });
  });
});
