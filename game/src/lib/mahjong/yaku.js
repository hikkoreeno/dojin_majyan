// src/lib/mahjong/yaku.js - 役判定

import { countTiles } from './hand.js';

// ドラ表示牌からドラを特定
export function getDoraFromIndicator(indicator) {
  if (indicator.type === 'honor') {
    if (indicator.value <= 4) {
      return { type: 'honor', value: (indicator.value % 4) + 1 };
    }
    return { type: 'honor', value: ((indicator.value - 5 + 1) % 3) + 5 };
  }
  return { type: indicator.type, value: (indicator.value % 9) + 1 };
}

export function countDora(hand, melds, doraIndicators) {
  const doraList = doraIndicators.map(getDoraFromIndicator);
  const allTiles = [...hand, ...melds.flatMap(m => m.tiles)];
  return allTiles.reduce((sum, tile) => {
    return sum + doraList.filter(d => d.type === tile.type && d.value === tile.value).length;
  }, 0);
}

export function countRedDora(hand, melds) {
  const allTiles = [...hand, ...melds.flatMap(m => m.tiles)];
  return allTiles.filter(t => t.isRed).length;
}

// 断幺九: 中張牌のみ
export function checkTanyao(hand, melds) {
  const allTiles = [...hand, ...melds.flatMap(m => m.tiles)];
  const ok = allTiles.every(t => t.type !== 'honor' && t.value >= 2 && t.value <= 8);
  return ok ? { name: '断幺九', han: 1 } : null;
}

// 役牌
export function checkYakuhai(hand, melds, context) {
  const result = [];
  // 手牌内の刻子も考慮（暗刻）
  const allMelds = [...melds];

  // 手牌から暗刻を検出
  const counts = countTiles(hand);
  for (const [key, cnt] of Object.entries(counts)) {
    if (cnt >= 3) {
      const [type, val] = key.split('-');
      if (type === 'honor') {
        allMelds.push({ type: 'anko', tiles: [{ type, value: parseInt(val) }] });
      }
    }
  }

  for (const meld of allMelds) {
    if (meld.type !== 'pon' && meld.type !== 'kan' && meld.type !== 'anko' && meld.type !== 'ankan') continue;
    const tile = meld.tiles[0];
    if (tile.type !== 'honor') continue;
    if (tile.value >= 5) {
      const names = { 5: '白', 6: '發', 7: '中' };
      result.push({ name: names[tile.value], han: 1 });
    }
    if (tile.value === context.roundWind) {
      result.push({ name: '場風', han: 1 });
    }
    if (tile.value === context.seatWind) {
      result.push({ name: '自風', han: 1 });
    }
  }
  return result;
}

// 七対子
export function checkChitoitsu(hand) {
  if (hand.length !== 14) return null;
  const counts = countTiles(hand);
  const vals = Object.values(counts);
  if (vals.every(v => v === 2) && vals.length === 7) {
    return { name: '七対子', han: 2 };
  }
  return null;
}

// 門前清自摸和
export function checkMenzenTsumo(context) {
  if (context.isTsumo && context.isMenzen) {
    return { name: '門前清自摸和', han: 1 };
  }
  return null;
}

// 対々和
export function checkToitoi(hand, melds) {
  if (melds.some(m => m.type === 'chi')) return null;
  const counts = countTiles(hand);
  // 手牌から刻子・対子のみか確認（14枚で対々和判定は complex なので副露ありの場合のみ簡易判定）
  if (melds.length === 0) return null;
  const allHonors = melds.every(m => m.type === 'pon' || m.type === 'kan' || m.type === 'ankan');
  if (!allHonors) return null;
  // 残り手牌が刻子+雀頭か確認
  return null; // 簡略化のため省略
}

// 全役判定
export function calculateYaku(hand, melds, context) {
  const yakuList = [];

  if (context.isRiichi) yakuList.push({ name: 'リーチ', han: 1 });
  if (context.isIppatsu) yakuList.push({ name: '一発', han: 1 });

  const tsumo = checkMenzenTsumo(context);
  if (tsumo) yakuList.push(tsumo);

  const tanyao = checkTanyao(hand, melds);
  if (tanyao) yakuList.push(tanyao);

  const chitoi = checkChitoitsu(hand);
  if (chitoi) yakuList.push(chitoi);

  const yakuhai = checkYakuhai(hand, melds, context);
  yakuList.push(...yakuhai);

  // ドラ
  const doraCount = countDora(hand, melds, context.doraIndicators || []);
  if (doraCount > 0) yakuList.push({ name: 'ドラ', han: doraCount });

  // 裏ドラ（リーチ時）
  if (context.isRiichi && context.uraDoraIndicators && context.uraDoraIndicators.length > 0) {
    const uraCount = countDora(hand, melds, context.uraDoraIndicators);
    if (uraCount > 0) yakuList.push({ name: '裏ドラ', han: uraCount });
  }

  // 赤ドラ
  const redCount = countRedDora(hand, melds);
  if (redCount > 0) yakuList.push({ name: '赤ドラ', han: redCount });

  return yakuList;
}
