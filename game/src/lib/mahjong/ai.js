// src/lib/mahjong/ai.js - AIロジック

import { countTiles } from './hand.js';
import { calculateShanten } from './hand.js';

export function getSafetyScore(tile, opponentDiscards, opponentRiichi) {
  if (!opponentRiichi) return 100;
  const isGenbutsu = opponentDiscards.some(d => d.type === tile.type && d.value === tile.value);
  if (isGenbutsu) return 100;
  if (tile.type === 'honor') return 50;
  if (tile.value === 1 || tile.value === 9) return 55;
  if (tile.value === 2 || tile.value === 8) return 45;
  if (tile.value === 3 || tile.value === 7) return 35;
  return 20;
}

function isIsolated(tile, hand) {
  return !hand.some(t => {
    if (t.id === tile.id) return false;
    if (t.type !== tile.type) return false;
    if (t.type === 'honor') return t.value === tile.value;
    return Math.abs(t.value - tile.value) <= 2;
  });
}

export function selectDiscard(hand, options = {}) {
  const { opponentDiscards = [], opponentRiichi = false, missRate = 0.15 } = options;

  const evaluations = hand.map(tile => {
    const afterHand = hand.filter(t => t.id !== tile.id);
    const afterShanten = calculateShanten(afterHand);
    let score = -afterShanten * 100;

    if (isIsolated(tile, hand)) score -= 20;
    if (tile.type === 'honor') score -= 10;
    if (tile.value === 1 || tile.value === 9) score -= 5;

    if (opponentRiichi) {
      score += getSafetyScore(tile, opponentDiscards, opponentRiichi) * 0.5;
    }

    if (tile.isRed) score += 40;

    return { tile, score };
  });

  evaluations.sort((a, b) => a.score - b.score);

  if (Math.random() < missRate) {
    const idx = Math.floor(Math.random() * Math.min(3, evaluations.length));
    return evaluations[idx].tile;
  }
  return evaluations[0].tile;
}
