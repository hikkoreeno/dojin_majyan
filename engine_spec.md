# engine_spec.md - 麻雀ゲームエンジン仕様

このファイルは麻雀ゲームのコード実装に特化した技術仕様書です。

---

## 1. 技術スタック

```
フレームワーク: React
状態管理: Zustand
ビルドツール: Vite
言語: JavaScript (ES6+)
スタイル: CSS3
```

---

## 2. ディレクトリ構造

```
game/
├── src/
│   ├── main.jsx              # エントリーポイント
│   ├── App.jsx               # 画面ルーター
│   ├── App.css               # グローバルスタイル
│   │
│   ├── lib/mahjong/          # 麻雀エンジン
│   │   ├── index.js          # エクスポート
│   │   ├── tiles.js          # 牌システム
│   │   ├── hand.js           # 手牌評価
│   │   ├── yaku.js           # 役判定
│   │   ├── scoring.js        # 点数計算
│   │   ├── ai.js             # AIロジック
│   │   └── game.js           # ゲームエンジン
│   │
│   ├── stores/
│   │   └── gameStore.js      # グローバル状態
│   │
│   └── components/           # UIコンポーネント
│       ├── TitleScreen.jsx
│       ├── NovelScreen.jsx
│       ├── CharacterSelectScreen.jsx
│       ├── DiceRollScreen.jsx
│       ├── MahjongScreen.jsx
│       ├── MahjongScreen.css
│       ├── VNScreen.jsx
│       ├── IntervalScreen.jsx
│       ├── EndingScreen.jsx
│       ├── GalleryScreen.jsx
│       └── SettingsScreen.jsx
│
├── public/
│   ├── config.json           # ゲーム設定
│   └── cg/                   # キャラクター画像
│
└── dist/                     # ビルド出力
```

---

## 2.1 アセットパス規則

### キャラクター画像（CG）

```
/cg/{familyId}/{characterId}/mahjong/{stripFolder}/{number}.jpg

パラメータ:
- familyId: 家族ID (fujisaki, murakami, kiritani, kuon)
- characterId: キャラID (mitsuki, yui, sana, yuka, など)
- stripFolder: 服装段階 (clothed, underwear, nude)
- number: 画像番号 (010, 020, など)

例:
/cg/fujisaki/mitsuki/mahjong/clothed/010.jpg   # 着衣
/cg/fujisaki/mitsuki/mahjong/underwear/010.jpg # 下着
/cg/fujisaki/mitsuki/mahjong/nude/010.jpg      # 全裸
/cg/fujisaki/yui/mahjong/clothed/010.jpg       # 母親・着衣
```

### 背景画像

```
/bg/{scene}.jpg

例:
/bg/living_night.jpg    # 夜のリビング
/bg/entrance_night.jpg  # 夜の玄関
```

### 画像取得ユーティリティ

```javascript
function getCharacterImagePath(familyId, characterId, stripStage) {
  const folders = ['clothed', 'underwear', 'nude'];
  const folder = folders[stripStage] || 'clothed';
  return `/cg/${familyId}/${characterId}/mahjong/${folder}/010.jpg`;
}
```

---

## 3. tiles.js - 牌システム

### 3.1 牌オブジェクト構造

```javascript
tile = {
  id: 'man_1_0',      // ユニークID
  type: 'man',        // 'man' | 'pin' | 'sou' | 'honor'
  value: 1,           // 1-9（数牌）, 1-7（字牌）
  isRed: false        // 赤ドラフラグ
}
```

### 3.2 主要関数

```javascript
// 牌山生成（136枚）
function createTileSet() {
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
          // 5の3枚目は赤ドラ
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

// シャッフル（Fisher-Yates）
function shuffleTiles(tiles) {
  const shuffled = [...tiles];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// 手牌ソート
function sortHand(hand) {
  const typeOrder = { man: 0, pin: 1, sou: 2, honor: 3 };
  return [...hand].sort((a, b) => {
    if (typeOrder[a.type] !== typeOrder[b.type]) {
      return typeOrder[a.type] - typeOrder[b.type];
    }
    return a.value - b.value;
  });
}

// 牌比較
function tilesEqual(a, b) {
  return a.type === b.type && a.value === b.value;
}
```

---

## 4. hand.js - 手牌評価

### 4.1 向聴数計算

```javascript
function calculateShanten(hand, melds = []) {
  const counts = countTiles(hand);
  const meldCount = melds.length;

  // 通常形
  const normalShanten = calculateNormalShanten(counts, meldCount);

  // 七対子
  const chitoiShanten = calculateChitoiShanten(counts);

  // 国士無双
  const kokushiShanten = calculateKokushiShanten(counts);

  return Math.min(normalShanten, chitoiShanten, kokushiShanten);
}

function calculateNormalShanten(counts, meldCount) {
  let minShanten = 8;

  // 雀頭候補を探索
  for (const [key, count] of Object.entries(counts)) {
    if (count >= 2) {
      const tempCounts = { ...counts };
      tempCounts[key] -= 2;
      const shanten = calculateMentsuShanten(tempCounts, 4 - meldCount, 0);
      minShanten = Math.min(minShanten, shanten);
    }
  }

  // 雀頭なしのケース
  const noHeadShanten = calculateMentsuShanten(counts, 4 - meldCount, 1);
  minShanten = Math.min(minShanten, noHeadShanten);

  return minShanten;
}

function calculateMentsuShanten(counts, needMentsu, needHead) {
  if (needMentsu === 0) {
    return needHead - 1;
  }

  let minShanten = 8;
  const firstKey = findFirstNonZero(counts);

  if (!firstKey) {
    return 8 - 2 * (4 - needMentsu) - needHead;
  }

  const { type, value } = parseKey(firstKey);

  // 刻子
  if (counts[firstKey] >= 3) {
    counts[firstKey] -= 3;
    minShanten = Math.min(minShanten,
      calculateMentsuShanten(counts, needMentsu - 1, needHead));
    counts[firstKey] += 3;
  }

  // 順子（数牌のみ）
  if (type !== 'honor' && value <= 7) {
    const k2 = `${type}-${value + 1}`;
    const k3 = `${type}-${value + 2}`;
    if (counts[k2] >= 1 && counts[k3] >= 1) {
      counts[firstKey]--;
      counts[k2]--;
      counts[k3]--;
      minShanten = Math.min(minShanten,
        calculateMentsuShanten(counts, needMentsu - 1, needHead));
      counts[firstKey]++;
      counts[k2]++;
      counts[k3]++;
    }
  }

  // 塔子（対子、両面、嵌張）
  // ...省略

  return minShanten;
}
```

### 4.2 テンパイ判定

```javascript
function checkTenpai(hand, melds = []) {
  const shanten = calculateShanten(hand, melds);

  if (shanten !== 0) {
    return { isTenpai: false, waits: [] };
  }

  // 待ち牌を列挙
  const waits = [];
  const allTileTypes = getAllPossibleTiles();

  for (const tile of allTileTypes) {
    const testHand = [...hand, tile];
    if (isWinningHand(testHand, melds)) {
      waits.push(tile);
    }
  }

  return { isTenpai: true, waits };
}
```

### 4.3 和了判定

```javascript
function isWinningHand(hand, melds = []) {
  const meldTileCount = melds.reduce((sum, m) => sum + m.tiles.length, 0);
  const expectedHandSize = 14 - meldTileCount;

  if (hand.length !== expectedHandSize) {
    return false;
  }

  // 七対子
  if (melds.length === 0 && isChitoitsu(hand)) {
    return true;
  }

  // 国士無双
  if (melds.length === 0 && isKokushi(hand)) {
    return true;
  }

  // 通常形
  return isNormalWin(hand);
}

function isChitoitsu(hand) {
  if (hand.length !== 14) return false;

  const counts = countTiles(hand);
  const pairs = Object.values(counts).filter(c => c === 2);

  return pairs.length === 7;
}

function isKokushi(hand) {
  if (hand.length !== 14) return false;

  const yaochuu = [
    'man-1', 'man-9', 'pin-1', 'pin-9', 'sou-1', 'sou-9',
    'honor-1', 'honor-2', 'honor-3', 'honor-4',
    'honor-5', 'honor-6', 'honor-7'
  ];

  const counts = countTiles(hand);
  let pairCount = 0;
  let uniqueCount = 0;

  for (const key of yaochuu) {
    const count = counts[key] || 0;
    if (count >= 1) uniqueCount++;
    if (count >= 2) pairCount++;
  }

  return uniqueCount === 13 && pairCount === 1;
}
```

---

## 5. yaku.js - 役判定

### 5.1 役判定関数群

```javascript
// リーチ
function checkRiichi(context) {
  return context.isRiichi ? { name: 'リーチ', han: 1 } : null;
}

// 一発
function checkIppatsu(context) {
  return context.isIppatsu ? { name: '一発', han: 1 } : null;
}

// 門前清自摸和
function checkTsumo(context) {
  if (context.isTsumo && context.isMenzen) {
    return { name: '門前清自摸和', han: 1 };
  }
  return null;
}

// 断幺九
function checkTanyao(hand, melds) {
  const allTiles = [...hand, ...melds.flatMap(m => m.tiles)];
  const isAllSimple = allTiles.every(tile =>
    tile.type !== 'honor' &&
    tile.value >= 2 &&
    tile.value <= 8
  );
  return isAllSimple ? { name: '断幺九', han: 1 } : null;
}

// 平和
function checkPinfu(hand, context) {
  if (!context.isMenzen) return null;
  // 順子4組 + 役牌以外の雀頭 + 両面待ち
  // ...判定ロジック
}

// 役牌
function checkYakuhai(melds, context) {
  const yakuList = [];

  for (const meld of melds) {
    if (meld.type !== 'pon' && meld.type !== 'kan') continue;
    const tile = meld.tiles[0];
    if (tile.type !== 'honor') continue;

    // 三元牌
    if (tile.value >= 5) {
      const names = ['', '', '', '', '', '白', '發', '中'];
      yakuList.push({ name: names[tile.value], han: 1 });
    }

    // 場風
    if (tile.value === context.roundWind) {
      yakuList.push({ name: '場風', han: 1 });
    }

    // 自風
    if (tile.value === context.seatWind) {
      yakuList.push({ name: '自風', han: 1 });
    }
  }

  return yakuList;
}

// 全役を判定
function calculateYaku(hand, melds, context) {
  const yakuList = [];

  // 1翻役
  if (checkRiichi(context)) yakuList.push(checkRiichi(context));
  if (checkIppatsu(context)) yakuList.push(checkIppatsu(context));
  if (checkTsumo(context)) yakuList.push(checkTsumo(context));
  if (checkTanyao(hand, melds)) yakuList.push(checkTanyao(hand, melds));
  // ...他の役

  // ドラ
  const doraCount = countDora(hand, melds, context.doraIndicators);
  if (doraCount > 0) {
    yakuList.push({ name: 'ドラ', han: doraCount });
  }

  // 赤ドラ
  const redCount = countRedDora(hand, melds);
  if (redCount > 0) {
    yakuList.push({ name: '赤ドラ', han: redCount });
  }

  return yakuList;
}
```

---

## 6. scoring.js - 点数計算

### 6.1 符計算

```javascript
function calculateFu(hand, melds, context) {
  // 七対子は固定25符
  if (melds.length === 0 && isChitoitsu(hand)) {
    return 25;
  }

  // 平和ツモは固定20符
  if (context.isTsumo && checkPinfu(hand, context)) {
    return 20;
  }

  let fu = 20; // 副底

  // 門前ロン
  if (!context.isTsumo && context.isMenzen) {
    fu += 10;
  }

  // ツモ（平和以外）
  if (context.isTsumo) {
    fu += 2;
  }

  // 面子符
  for (const meld of melds) {
    fu += getMeldFu(meld);
  }

  // 暗刻子符（手牌内）
  fu += getHandMeldFu(hand);

  // 雀頭符
  fu += getHeadFu(hand, context);

  // 待ち符
  fu += getWaitFu(hand, context.winTile);

  // 切り上げ
  return Math.ceil(fu / 10) * 10;
}

function getMeldFu(meld) {
  const tile = meld.tiles[0];
  const isYaochuu = tile.type === 'honor' ||
    tile.value === 1 || tile.value === 9;

  const fuTable = {
    chi: 0,
    pon: isYaochuu ? 4 : 2,      // 明刻
    anko: isYaochuu ? 8 : 4,     // 暗刻
    minkan: isYaochuu ? 16 : 8,  // 明槓
    ankan: isYaochuu ? 32 : 16   // 暗槓
  };

  return fuTable[meld.type] || 0;
}
```

### 6.2 点数計算

```javascript
function calculateScore(han, fu, isDealer, isTsumo) {
  // 満貫以上
  if (han >= 13) {
    return getYakumanScore(isDealer, isTsumo);
  }
  if (han >= 11) {
    return getSanbaiman(isDealer, isTsumo);
  }
  if (han >= 8) {
    return getBaiman(isDealer, isTsumo);
  }
  if (han >= 6) {
    return getHaneman(isDealer, isTsumo);
  }
  if (han >= 5 || (han === 4 && fu >= 40) || (han === 3 && fu >= 70)) {
    return getMangan(isDealer, isTsumo);
  }

  // 通常計算
  const basePoint = fu * Math.pow(2, han + 2);
  const limitedBase = Math.min(basePoint, 2000); // 満貫制限

  if (isTsumo) {
    if (isDealer) {
      const each = Math.ceil(limitedBase * 2 / 100) * 100;
      return { each, total: each * 3 };
    } else {
      const dealer = Math.ceil(limitedBase * 2 / 100) * 100;
      const nonDealer = Math.ceil(limitedBase / 100) * 100;
      return { dealer, nonDealer, total: dealer + nonDealer * 2 };
    }
  } else {
    // ロン
    const multiplier = isDealer ? 6 : 4;
    const total = Math.ceil(limitedBase * multiplier / 100) * 100;
    return { total };
  }
}

function getMangan(isDealer, isTsumo) {
  if (isTsumo) {
    return isDealer
      ? { each: 4000, total: 12000 }
      : { dealer: 4000, nonDealer: 2000, total: 8000 };
  }
  return { total: isDealer ? 12000 : 8000 };
}
```

---

## 7. ai.js - AIロジック

### 7.1 打牌選択

```javascript
function selectDiscard(hand, options = {}) {
  const {
    opponentDiscards = [],
    opponentRiichi = false,
    visibleTiles = [],
    missRate = 0.15
  } = options;

  // 各牌の評価値を計算
  const evaluations = hand.map(tile => ({
    tile,
    score: evaluateDiscard(tile, hand, options)
  }));

  // スコア順にソート（高いほど捨てたくない）
  evaluations.sort((a, b) => a.score - b.score);

  // ミス確率で選択
  if (Math.random() < missRate) {
    // 上位3枚からランダム選択
    const index = Math.floor(Math.random() * Math.min(3, evaluations.length));
    return { tile: evaluations[index].tile };
  }

  return { tile: evaluations[0].tile };
}

function evaluateDiscard(tile, hand, options) {
  let score = 0;

  // 向聴数への影響
  const currentShanten = calculateShanten(hand);
  const afterHand = hand.filter(t => t.id !== tile.id);
  const afterShanten = calculateShanten(afterHand);
  score += (currentShanten - afterShanten) * 100;

  // 孤立牌ペナルティ
  if (isIsolated(tile, hand)) {
    score -= 30;
  }

  // 安全度（相手リーチ時）
  if (options.opponentRiichi) {
    const safety = getSafetyScore(tile, options.opponentDiscards,
      true, options.visibleTiles);
    score += safety;
  }

  // ドラは残す
  if (options.doraIndicators) {
    if (isDoraTile(tile, options.doraIndicators)) {
      score += 50;
    }
  }

  return score;
}
```

### 7.2 安全度計算

```javascript
function getSafetyScore(tile, opponentDiscards, opponentRiichi, visibleTiles) {
  if (!opponentRiichi) return 100;

  // 現物（完全安全）
  const isGenbutsu = opponentDiscards.some(d =>
    d.type === tile.type && d.value === tile.value
  );
  if (isGenbutsu) return 100;

  // スジ
  if (tile.type !== 'honor') {
    const suji = getSujiTiles(tile);
    const hasSujiSafe = suji.some(s =>
      opponentDiscards.some(d => d.type === s.type && d.value === s.value)
    );
    if (hasSujiSafe) return 75;
  }

  // 字牌
  if (tile.type === 'honor') {
    // 場に3枚見えていれば安全
    const seenCount = visibleTiles.filter(t =>
      t.type === tile.type && t.value === tile.value
    ).length;
    if (seenCount >= 3) return 95;
    return 50;
  }

  // 端牌
  if (tile.value === 1 || tile.value === 9) return 55;

  // 2,8
  if (tile.value === 2 || tile.value === 8) return 45;

  // 3,7
  if (tile.value === 3 || tile.value === 7) return 35;

  // 中張牌（4,5,6）- 最も危険
  return 20;
}

function getSujiTiles(tile) {
  if (tile.type === 'honor') return [];

  const result = [];
  // 外側のスジ
  if (tile.value >= 4) {
    result.push({ type: tile.type, value: tile.value - 3 });
  }
  if (tile.value <= 6) {
    result.push({ type: tile.type, value: tile.value + 3 });
  }
  return result;
}
```

---

## 8. game.js - ゲームエンジン

### 8.1 ゲーム状態

```javascript
class MahjongGame {
  constructor(options = {}) {
    this.missRate = options.missRate ?? 0.15;

    // 山・手牌
    this.wall = [];
    this.deadWall = [];
    this.playerHand = [];
    this.opponentHand = [];

    // 捨て牌
    this.playerDiscards = [];
    this.opponentDiscards = [];

    // 副露
    this.playerMelds = [];
    this.opponentMelds = [];

    // ドラ
    this.doraIndicators = [];

    // 状態
    this.phase = GAME_PHASE.WAITING;
    this.playerRiichi = false;
    this.opponentRiichi = false;

    // スコア
    this.playerScore = 25000;
    this.opponentScore = 25000;
  }

  // 状態取得
  getGameState() {
    return {
      phase: this.phase,
      playerHand: [...this.playerHand],
      opponentHandCount: this.opponentHand.length,
      playerDiscards: [...this.playerDiscards],
      opponentDiscards: [...this.opponentDiscards],
      playerMelds: [...this.playerMelds],
      opponentMelds: [...this.opponentMelds],
      doraIndicators: [...this.doraIndicators],
      wall: this.wall.length,
      playerRiichi: this.playerRiichi,
      opponentRiichi: this.opponentRiichi,
      playerScore: this.playerScore,
      opponentScore: this.opponentScore
    };
  }
}
```

### 8.2 局開始

```javascript
startRound() {
  // 山生成
  this.wall = shuffleTiles(createTileSet());

  // 王牌分離（14枚）
  this.deadWall = this.wall.splice(0, 14);

  // ドラ表示
  this.doraIndicators = [this.deadWall[0]];

  // 配牌（各13枚）
  this.playerHand = sortHand(this.wall.splice(0, 13));
  this.opponentHand = sortHand(this.wall.splice(0, 13));

  // 状態リセット
  this.playerDiscards = [];
  this.opponentDiscards = [];
  this.playerMelds = [];
  this.opponentMelds = [];
  this.playerRiichi = false;
  this.opponentRiichi = false;

  // プレイヤーターン開始（ツモから）
  return this.playerDraw();
}
```

### 8.3 ツモ処理

```javascript
playerDraw() {
  if (this.wall.length === 0) {
    this.phase = GAME_PHASE.ROUND_END;
    return { type: 'draw' };
  }

  const tile = this.wall.shift();
  this.playerHand.push(tile);
  this.phase = GAME_PHASE.PLAYER_DISCARD;

  // 和了判定
  const canTsumo = isWinningHand(this.playerHand, this.playerMelds);

  // リーチ判定
  const shanten = calculateShanten(this.playerHand.slice(0, 13), this.playerMelds);
  const canRiichi = !this.playerRiichi &&
    this.playerMelds.length === 0 &&
    shanten === 0;

  return {
    type: 'draw',
    tile,
    canTsumo,
    canRiichi
  };
}
```

### 8.4 打牌処理

```javascript
playerDiscard(tile) {
  // 手牌から除去
  const index = this.playerHand.findIndex(t => t.id === tile.id);
  if (index === -1) return null;

  this.playerHand.splice(index, 1);
  this.playerDiscards.push(tile);

  // 相手のロン判定
  if (this.canOpponentRon(tile)) {
    return this.opponentRon(tile);
  }

  // 相手ターン処理
  return this.opponentTurn();
}

opponentTurn() {
  // ツモ
  if (this.wall.length === 0) {
    this.phase = GAME_PHASE.ROUND_END;
    return { type: 'draw' };
  }

  const tile = this.wall.shift();
  this.opponentHand.push(tile);

  // ツモ和了判定
  if (isWinningHand(this.opponentHand, this.opponentMelds)) {
    if (this.shouldOpponentTsumo()) {
      return this.handleOpponentTsumo();
    }
  }

  // 打牌選択
  const discardResult = selectDiscard(this.opponentHand, {
    opponentDiscards: this.playerDiscards,
    opponentRiichi: this.playerRiichi,
    visibleTiles: [...this.playerDiscards, ...this.opponentDiscards],
    missRate: this.missRate
  });

  const discardTile = discardResult.tile;

  // 手牌から除去
  const index = this.opponentHand.findIndex(t => t.id === discardTile.id);
  this.opponentHand.splice(index, 1);
  this.opponentHand = sortHand(this.opponentHand);
  this.opponentDiscards.push(discardTile);

  this.phase = GAME_PHASE.PLAYER_TURN;

  // プレイヤーの鳴き判定
  const canRon = this.canPlayerRon(discardTile);
  const canPon = this.canPlayerPon(discardTile);
  const canChi = this.canPlayerChi(discardTile);

  if (canRon || canPon || canChi) {
    return {
      type: 'opponent_discard',
      tile: discardTile,
      canRon,
      canPon,
      canChi,
      chiPatterns: canChi ? this.getChiPatterns(discardTile) : []
    };
  }

  // 自動でプレイヤーのツモへ
  return {
    type: 'opponent_discard',
    tile: discardTile,
    nextAction: 'player_draw'
  };
}
```

### 8.5 鳴き処理

```javascript
playerPon() {
  const lastTile = this.opponentDiscards[this.opponentDiscards.length - 1];

  // 手牌から2枚取得
  const matching = this.playerHand.filter(t =>
    t.type === lastTile.type && t.value === lastTile.value
  );

  if (matching.length < 2) return null;

  // 副露作成
  const meld = {
    type: 'pon',
    tiles: [matching[0], matching[1], lastTile],
    fromPlayer: 'opponent'
  };

  // 手牌から除去
  for (const tile of matching.slice(0, 2)) {
    const idx = this.playerHand.findIndex(t => t.id === tile.id);
    this.playerHand.splice(idx, 1);
  }

  // 捨て牌から除去
  this.opponentDiscards.pop();

  this.playerMelds.push(meld);
  this.phase = GAME_PHASE.PLAYER_DISCARD;

  return { type: 'pon', meld };
}

playerChi(pattern) {
  // pattern: チーで使う手牌の2枚を指定
  const lastTile = this.opponentDiscards[this.opponentDiscards.length - 1];

  const meld = {
    type: 'chi',
    tiles: [...pattern, lastTile].sort((a, b) => a.value - b.value),
    fromPlayer: 'opponent'
  };

  // 手牌から除去
  for (const tile of pattern) {
    const idx = this.playerHand.findIndex(t => t.id === tile.id);
    this.playerHand.splice(idx, 1);
  }

  this.opponentDiscards.pop();
  this.playerMelds.push(meld);
  this.phase = GAME_PHASE.PLAYER_DISCARD;

  return { type: 'chi', meld };
}
```

### 8.6 和了処理

```javascript
playerTsumo() {
  const result = this.calculateWinResult(true, null);
  this.applyScore(result, true);
  this.phase = GAME_PHASE.ROUND_END;

  return {
    type: 'player_win',
    winType: 'tsumo',
    ...result
  };
}

playerRon() {
  const ronTile = this.opponentDiscards[this.opponentDiscards.length - 1];
  const result = this.calculateWinResult(false, ronTile);
  this.applyScore(result, true);
  this.phase = GAME_PHASE.ROUND_END;

  return {
    type: 'player_win',
    winType: 'ron',
    ...result
  };
}

calculateWinResult(isTsumo, ronTile) {
  const context = {
    isTsumo,
    isMenzen: this.playerMelds.length === 0,
    isRiichi: this.playerRiichi,
    isIppatsu: false, // 簡略化
    doraIndicators: this.doraIndicators,
    roundWind: 1, // 東
    seatWind: 1,  // 東
    winTile: isTsumo ? this.playerHand[this.playerHand.length - 1] : ronTile
  };

  const yakuList = calculateYaku(this.playerHand, this.playerMelds, context);
  const han = yakuList.reduce((sum, y) => sum + y.han, 0);
  const fu = calculateFu(this.playerHand, this.playerMelds, context);
  const scoreResult = calculateScore(han, fu, true, isTsumo);

  return {
    yaku: yakuList,
    han,
    fu,
    score: scoreResult.total,
    rankName: getRankName(han)
  };
}
```

---

## 9. gameStore.js - 状態管理

### 9.1 Zustand ストア構造

```javascript
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useGameStore = create(
  persist(
    (set, get) => ({
      // 画面制御
      currentScreen: SCREENS.TITLE,
      setScreen: (screen) => set({ currentScreen: screen }),

      // 設定
      config: null,
      loadConfig: async () => {
        const response = await fetch('/config.json');
        const config = await response.json();
        set({ config });
      },

      // ゲーム進行
      selectedFamily: null,
      currentCharacter: null,
      currentPhase: 0, // 0: 娘, 1: 母
      stripStage: 0,
      playerWins: 0,
      opponentWins: 0,
      gameResult: { daughterWin: null, motherWin: null },

      // チート設定
      autoWin: false,
      dealInPrevention: false,
      discardAssist: false,
      difficulty: 'normal',

      // アクション
      recordPlayerWin: () => {
        const { playerWins, stripStage } = get();
        set({
          playerWins: playerWins + 1,
          stripStage: Math.min(stripStage + 1, 2)
        });
        if (playerWins + 1 >= 3) {
          get().endBattle(true);
        }
      },

      recordOpponentWin: () => {
        const { opponentWins } = get();
        set({ opponentWins: opponentWins + 1 });
        if (opponentWins + 1 >= 3) {
          get().endBattle(false);
        }
      },

      // ...その他のアクション
    }),
    {
      name: 'oyakodon-mahjong-save',
      partialize: (state) => ({
        unlockedFamilies: state.unlockedFamilies,
        unlockedCGs: state.unlockedCGs,
        // ...永続化する項目
      })
    }
  )
);
```

---

## 10. エクスポート構成

### 10.1 lib/mahjong/index.js

```javascript
// tiles.js
export { createTileSet, shuffleTiles, sortHand, tilesEqual } from './tiles.js';

// hand.js
export { calculateShanten, checkTenpai, isWinningHand } from './hand.js';

// yaku.js
export { calculateYaku, checkYakuhai, countDora } from './yaku.js';

// scoring.js
export { calculateFu, calculateScore, getRankName } from './scoring.js';

// ai.js
export { selectDiscard, getSafetyScore } from './ai.js';

// game.js
export { MahjongGame, GAME_PHASE } from './game.js';
```

---

## 11. 定数定義

```javascript
// ゲームフェーズ
export const GAME_PHASE = {
  WAITING: 'waiting',
  DEALING: 'dealing',
  PLAYER_TURN: 'player_turn',
  PLAYER_DISCARD: 'player_discard',
  PLAYER_CALL: 'player_call',
  OPPONENT_TURN: 'opponent_turn',
  ROUND_END: 'round_end',
  GAME_END: 'game_end'
};

// 画面
export const SCREENS = {
  TITLE: 'title',
  NOVEL: 'novel',
  CHARACTER_SELECT: 'characterSelect',
  DICE_ROLL: 'diceRoll',
  MAHJONG: 'mahjong',
  CLEAR_VN: 'clear_vn',
  DEFEAT_VN: 'defeat_vn',
  INTERVAL: 'interval',
  ENDING: 'ending',
  GALLERY: 'gallery',
  SETTINGS: 'settings',
  STORY_SELECT: 'storySelect',
  STORY: 'story'
};

// 難易度
export const DIFFICULTY = {
  EASY: 'easy',
  NORMAL: 'normal',
  HARD: 'hard',
  EXTREME: 'extreme'
};

export const DIFFICULTY_SETTINGS = {
  easy: { missRate: 0.30, name: '初級' },
  normal: { missRate: 0.15, name: '中級' },
  hard: { missRate: 0.05, name: '上級' },
  extreme: { missRate: 0.00, name: '鬼級' }
};
```

---

## 12. ユーティリティ関数

```javascript
// 牌カウント
function countTiles(tiles) {
  const counts = {};
  for (const tile of tiles) {
    const key = `${tile.type}-${tile.value}`;
    counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

// キーをパース
function parseKey(key) {
  const [type, value] = key.split('-');
  return { type, value: parseInt(value) };
}

// 最初の非ゼロキーを探す
function findFirstNonZero(counts) {
  for (const [key, count] of Object.entries(counts)) {
    if (count > 0) return key;
  }
  return null;
}

// 全牌種のリスト
function getAllPossibleTiles() {
  const tiles = [];
  ['man', 'pin', 'sou'].forEach(type => {
    for (let v = 1; v <= 9; v++) {
      tiles.push({ type, value: v });
    }
  });
  for (let v = 1; v <= 7; v++) {
    tiles.push({ type: 'honor', value: v });
  }
  return tiles;
}
```
