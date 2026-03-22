// src/lib/mahjong/tiles.js - 牌システム

/**
 * 牌オブジェクトの基本構造
 * @typedef {Object} Tile
 * @property {string} id - ユニークID
 * @property {string} type - 'man' | 'pin' | 'sou' | 'honor'
 * @property {number} value - 1-9（数牌）, 1-7（字牌: 1-4 東南西北, 5-7 白發中）
 * @property {boolean} isRed - 赤ドラフラグ
 */

/**
 * 136枚の牌セットを生成
 * @returns {Tile[]}
 */
export function createTileSet() {
  const tiles = [];
  let id = 0;

  // 数牌（各4枚×9種×3スート）
  ['man', 'pin', 'sou'].forEach(type => {
    for (let value = 1; value <= 9; value++) {
      for (let i = 0; i < 4; i++) {
        tiles.push({
          id: `${type}_${value}_${i}`,
          type,
          value,
          // 5の1枚目（i=0）を赤ドラとする（萬・筒・索 各1枚、計3枚）
          isRed: value === 5 && i === 0
        });
      }
    }
  });

  // 字牌（各4枚×7種）
  // 1-4: 東南西北, 5-7: 白發中
  for (let value = 1; value <= 7; value++) {
    for (let i = 0; i < 4; i++) {
      tiles.push({
        id: `honor_${value}_${i}`,
        type: 'honor',
        value,
        isRed: false
      });
    }
  }

  return tiles;
}

/**
 * 牌をシャッフル（Fisher-Yates）
 * @param {Tile[]} tiles 
 * @returns {Tile[]}
 */
export function shuffleTiles(tiles) {
  const shuffled = [...tiles];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * 手牌をソート
 * @param {Tile[]} hand 
 * @returns {Tile[]}
 */
export function sortHand(hand) {
  const typeOrder = { man: 0, pin: 1, sou: 2, honor: 3 };
  return [...hand].sort((a, b) => {
    if (typeOrder[a.type] !== typeOrder[b.type]) {
      return typeOrder[a.type] - typeOrder[b.type];
    }
    // 赤牌がある場合は優先的にソート（任意だが、通常は通常の5の後に置くか前か決める）
    if (a.value === b.value) {
      if (a.isRed !== b.isRed) return a.isRed ? -1 : 1;
      return 0;
    }
    return a.value - b.value;
  });
}

/**
 * 2つの牌が同じ種類・同じ値か判定
 * @param {Tile} a 
 * @param {Tile} b 
 * @returns {boolean}
 */
export function tilesEqual(a, b) {
  return a.type === b.type && a.value === b.value;
}
