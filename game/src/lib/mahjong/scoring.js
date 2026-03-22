// src/lib/mahjong/scoring.js - 点数計算

export function getRankName(han, fu) {
  if (han >= 13) return '役満';
  if (han >= 11) return '三倍満';
  if (han >= 8) return '倍満';
  if (han >= 6) return '跳満';
  if (han >= 5 || (han === 4 && fu >= 30) || (han === 3 && fu >= 70)) return '満貫';
  return '';
}

function getMangan(isDealer, isTsumo) {
  if (isTsumo) {
    return isDealer
      ? { each: 4000, total: 12000, payment: '全員から4000' }
      : { dealer: 4000, nonDealer: 2000, total: 8000, payment: '親4000・子2000' };
  }
  return { total: isDealer ? 12000 : 8000 };
}

function getHaneman(isDealer, isTsumo) {
  if (isTsumo) {
    return isDealer
      ? { each: 6000, total: 18000, payment: '全員から6000' }
      : { dealer: 6000, nonDealer: 3000, total: 12000, payment: '親6000・子3000' };
  }
  return { total: isDealer ? 18000 : 12000 };
}

function getBaiman(isDealer, isTsumo) {
  if (isTsumo) {
    return isDealer
      ? { each: 8000, total: 24000, payment: '全員から8000' }
      : { dealer: 8000, nonDealer: 4000, total: 16000, payment: '親8000・子4000' };
  }
  return { total: isDealer ? 24000 : 16000 };
}

function getSanbaiman(isDealer, isTsumo) {
  if (isTsumo) {
    return isDealer
      ? { each: 12000, total: 36000 }
      : { dealer: 12000, nonDealer: 6000, total: 24000 };
  }
  return { total: isDealer ? 36000 : 24000 };
}

function getYakumanScore(isDealer, isTsumo) {
  if (isTsumo) {
    return isDealer
      ? { each: 16000, total: 48000 }
      : { dealer: 16000, nonDealer: 8000, total: 32000 };
  }
  return { total: isDealer ? 48000 : 32000 };
}

export function calculateScore(han, fu, isDealer, isTsumo) {
  if (han >= 13) return getYakumanScore(isDealer, isTsumo);
  if (han >= 11) return getSanbaiman(isDealer, isTsumo);
  if (han >= 8)  return getBaiman(isDealer, isTsumo);
  if (han >= 6)  return getHaneman(isDealer, isTsumo);
  if (han >= 5 || (han === 4 && fu >= 30) || (han === 3 && fu >= 70)) {
    return getMangan(isDealer, isTsumo);
  }

  const basePoint = fu * Math.pow(2, han + 2);

  if (isTsumo) {
    if (isDealer) {
      const each = Math.ceil(basePoint * 2 / 100) * 100;
      return { each, total: each * 3 };
    } else {
      const dealer = Math.ceil(basePoint * 2 / 100) * 100;
      const nonDealer = Math.ceil(basePoint / 100) * 100;
      return { dealer, nonDealer, total: dealer + nonDealer * 2 };
    }
  } else {
    const multiplier = isDealer ? 6 : 4;
    const total = Math.ceil(basePoint * multiplier / 100) * 100;
    return { total };
  }
}

export function calculateFu(isTsumo, isMenzen, waitType = 'ryanmen') {
  let fu = 20;
  if (!isTsumo && isMenzen) fu += 10; // 門前ロン
  if (isTsumo) fu += 2; // ツモ
  // 待ち符
  if (waitType === 'kanchan' || waitType === 'penchan' || waitType === 'shanki') fu += 2;
  return Math.ceil(fu / 10) * 10;
}
