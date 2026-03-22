// src/lib/mahjong/index.js
export { createTileSet, shuffleTiles, sortHand, tilesEqual } from './tiles.js';
export { countTiles, calculateShanten, isWinningHand, getWaitingTiles } from './hand.js';
export { calculateYaku, countDora, countRedDora, getDoraFromIndicator } from './yaku.js';
export { calculateScore, calculateFu, getRankName } from './scoring.js';
export { selectDiscard, getSafetyScore } from './ai.js';
