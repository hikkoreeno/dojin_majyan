// src/lib/mahjong/hand.js - 手牌評価

export function countTiles(hand) {
  const counts = {};
  hand.forEach(tile => {
    const key = `${tile.type}-${tile.value}`;
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

// ---- 和了判定 ----

function canFormMelds(counts, needed) {
  if (needed === 0) return Object.values(counts).every(v => v === 0);
  const types = ['man', 'pin', 'sou', 'honor'];
  let firstKey = null;
  outer: for (const type of types) {
    const max = type === 'honor' ? 7 : 9;
    for (let val = 1; val <= max; val++) {
      const k = `${type}-${val}`;
      if ((counts[k] || 0) > 0) { firstKey = k; break outer; }
    }
  }
  if (!firstKey) return needed === 0;
  const [type, valueStr] = firstKey.split('-');
  const value = parseInt(valueStr);

  // 刻子
  if ((counts[firstKey] || 0) >= 3) {
    const nc = { ...counts };
    nc[firstKey] -= 3;
    if (canFormMelds(nc, needed - 1)) return true;
  }
  // 順子
  if (type !== 'honor' && value <= 7) {
    const k2 = `${type}-${value + 1}`;
    const k3 = `${type}-${value + 2}`;
    if ((counts[k2] || 0) > 0 && (counts[k3] || 0) > 0) {
      const nc = { ...counts };
      nc[firstKey]--; nc[k2]--; nc[k3]--;
      if (canFormMelds(nc, needed - 1)) return true;
    }
  }
  return false;
}

function isChitoitsu(hand) {
  if (hand.length !== 14) return false;
  const counts = countTiles(hand);
  const vals = Object.values(counts);
  return vals.length === 7 && vals.every(v => v === 2);
}

function isKokushi(hand) {
  if (hand.length !== 14) return false;
  const yaochuu = ['man-1','man-9','pin-1','pin-9','sou-1','sou-9',
    'honor-1','honor-2','honor-3','honor-4','honor-5','honor-6','honor-7'];
  const counts = countTiles(hand);
  let unique = 0, pair = 0;
  for (const k of yaochuu) {
    if ((counts[k] || 0) >= 1) unique++;
    if ((counts[k] || 0) >= 2) pair++;
  }
  return unique === 13 && pair >= 1;
}

export function isWinningHand(hand, melds = []) {
  const meldTiles = melds.reduce((s, m) => s + (m.tiles ? m.tiles.length : 3), 0);
  if (hand.length + meldTiles !== 14) return false;
  if (melds.length === 0 && isChitoitsu(hand)) return true;
  if (melds.length === 0 && isKokushi(hand)) return true;
  const needed = 4 - melds.length;
  const counts = countTiles(hand);
  for (const key in counts) {
    if (counts[key] >= 2) {
      const rem = { ...counts };
      rem[key] -= 2;
      if (canFormMelds(rem, needed)) return true;
    }
  }
  return false;
}

// ---- 向聴数計算 ----

function calcNormalShanten(counts, meldCount) {
  const needed = 4 - meldCount;
  let best = 8 - meldCount * 2;

  function search(cnt, mentsu, jantai, taatsu) {
    const remaining = needed - mentsu;
    const shanten = 8 - meldCount * 2 - mentsu * 2 - taatsu - jantai;
    if (taatsu + mentsu > needed) return;
    best = Math.min(best, shanten);
    if (shanten < 0) return;

    const types = ['man', 'pin', 'sou', 'honor'];
    let firstKey = null;
    outer: for (const type of types) {
      const max = type === 'honor' ? 7 : 9;
      for (let v = 1; v <= max; v++) {
        const k = `${type}-${v}`;
        if ((cnt[k] || 0) > 0) { firstKey = k; break outer; }
      }
    }
    if (!firstKey) return;

    const [type, valueStr] = firstKey.split('-');
    const value = parseInt(valueStr);

    // 刻子
    if ((cnt[firstKey] || 0) >= 3) {
      const nc = { ...cnt }; nc[firstKey] -= 3;
      search(nc, mentsu + 1, jantai, taatsu);
    }
    // 順子
    if (type !== 'honor' && value <= 7) {
      const k2 = `${type}-${value+1}`, k3 = `${type}-${value+2}`;
      if ((cnt[k2]||0) > 0 && (cnt[k3]||0) > 0) {
        const nc = { ...cnt }; nc[firstKey]--; nc[k2]--; nc[k3]--;
        search(nc, mentsu + 1, jantai, taatsu);
      }
    }
    // 雀頭
    if (jantai === 0 && (cnt[firstKey]||0) >= 2) {
      const nc = { ...cnt }; nc[firstKey] -= 2;
      search(nc, mentsu, 1, taatsu);
    }
    // 塔子: 対子
    if ((cnt[firstKey]||0) >= 2 && taatsu + mentsu < needed) {
      const nc = { ...cnt }; nc[firstKey] -= 2;
      search(nc, mentsu, jantai, taatsu + 1);
    }
    // 塔子: 両面・嵌張
    if (type !== 'honor') {
      if (value <= 8) {
        const k2 = `${type}-${value+1}`;
        if ((cnt[k2]||0) > 0 && taatsu + mentsu < needed) {
          const nc = { ...cnt }; nc[firstKey]--; nc[k2]--;
          search(nc, mentsu, jantai, taatsu + 1);
        }
      }
      if (value <= 7) {
        const k2 = `${type}-${value+2}`;
        if ((cnt[k2]||0) > 0 && taatsu + mentsu < needed) {
          const nc = { ...cnt }; nc[firstKey]--; nc[k2]--;
          search(nc, mentsu, jantai, taatsu + 1);
        }
      }
    }
    // 孤立牌は捨てる
    const nc = { ...cnt }; nc[firstKey]--;
    search(nc, mentsu, jantai, taatsu);
  }

  search(counts, 0, 0, 0);
  return best;
}

function calcChitoiShanten(counts) {
  let pairs = 0;
  for (const v of Object.values(counts)) {
    if (v >= 2) pairs++;
  }
  return 6 - pairs;
}

function calcKokushiShanten(counts) {
  const yaochuu = ['man-1','man-9','pin-1','pin-9','sou-1','sou-9',
    'honor-1','honor-2','honor-3','honor-4','honor-5','honor-6','honor-7'];
  let unique = 0, pair = 0;
  for (const k of yaochuu) {
    if ((counts[k]||0) >= 1) unique++;
    if ((counts[k]||0) >= 2) pair++;
  }
  return 13 - unique - (pair > 0 ? 1 : 0);
}

export function calculateShanten(hand, melds = []) {
  if (hand.length === 0) return 8;
  const counts = countTiles(hand);
  const meldCount = melds.length;
  const normal = calcNormalShanten(counts, meldCount);
  if (meldCount === 0) {
    return Math.min(normal, calcChitoiShanten(counts), calcKokushiShanten(counts));
  }
  return normal;
}

export function getWaitingTiles(hand, melds = []) {
  const waits = [];
  const types = ['man', 'pin', 'sou', 'honor'];
  for (const type of types) {
    const max = type === 'honor' ? 7 : 9;
    for (let v = 1; v <= max; v++) {
      const testTile = { id: `test-${type}-${v}`, type, value: v, isRed: false };
      const testHand = [...hand, testTile];
      if (isWinningHand(testHand, melds)) {
        waits.push({ type, value: v });
      }
    }
  }
  return waits;
}
