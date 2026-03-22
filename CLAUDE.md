# CLAUDE.md - 麻雀ゲーム汎用開発指示文

このファイルは麻雀ゲームを開発する際の汎用的な指示書です。
スクール生が様々な麻雀ゲームに対応できるよう、麻雀の基本ルールとシステム構造を網羅しています。

---

## 0. 技術スタック

**このプロジェクトはReactを使用して開発します。**

### プロジェクト配置ルール

**ゲームのソースコードは `game/` フォルダに作成してください。**
CLAUDE.mdと同じ階層に `game/` フォルダを作り、その中にViteプロジェクトを構築します。

```
（このフォルダ）/
├── CLAUDE.md          ← この指示書
├── engine_spec.md
├── UI_spec.md
├── input.md           ← ゲーム企画書
├── start.bat          ← 起動用バッチ（game/ を参照する）
└── game/              ← ★ここにゲームを作る
    ├── package.json
    ├── vite.config.js
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx
    │   ├── App.css
    │   ├── lib/mahjong/   ← 麻雀エンジン
    │   ├── stores/        ← 状態管理
    │   └── components/    ← UIコンポーネント
    └── public/
        └── characters/    ← キャラクター画像
```

### 起動方法

`start.bat` をダブルクリックするとゲームが起動します（自動で `npm install` → dev server起動 → ブラウザが開く）。

```
フレームワーク: React
状態管理: Zustand
ビルドツール: Vite
言語: JavaScript (ES6+) / JSX
スタイル: CSS3
```

### 必須パッケージ

```
react, react-dom, zustand, vite, @vitejs/plugin-react
```

### Reactコンポーネント規約

- 関数コンポーネントを使用（クラスコンポーネントは使用しない）
- Hooks（useState, useEffect, useCallback, useMemo, useRef）を活用
- ファイル拡張子は `.jsx`
- コンポーネント名はPascalCase（例: `MahjongScreen`）

---

## 1. 麻雀の基本ルール

### 1.1 牌の種類（全136枚、34種×4枚）

#### 数牌（108枚）
| 種類 | 表記 | 枚数 | 説明 |
|------|------|------|------|
| 萬子(man) | 一〜九 | 9種×4枚=36枚 | 赤文字で表示 |
| 筒子(pin) | ①〜⑨ | 9種×4枚=36枚 | 青文字で表示 |
| 索子(sou) | 1〜9 | 9種×4枚=36枚 | 緑文字で表示 |

#### 字牌（28枚）
| 種類 | 牌 | 枚数 |
|------|------|------|
| 風牌 | 東南西北 | 4種×4枚=16枚 |
| 三元牌 | 白發中 | 3種×4枚=12枚 |

#### 特殊牌
- **赤ドラ**: 各数牌の5に1枚ずつ赤牌（計3枚）
- 赤牌は1枚につき1翻加算

### 1.2 基本用語

```
牌の分類:
- 么九牌: 1,9の数牌 + 字牌
- 老頭牌: 1,9の数牌のみ
- 中張牌: 2〜8の数牌
- 幺九牌: 么九牌の別名
```

### 1.3 手牌の構成

```
和了形（アガリ形）:
- 4面子 + 1雀頭 = 14枚
- 面子: 刻子（同じ牌3枚）または 順子（連続数牌3枚）
- 雀頭: 同じ牌2枚（アタマ）

特殊形:
- 七対子: 7種類の対子（同じ牌2枚×7）
- 国士無双: 13種の么九牌 + 任意の么九牌1枚
```

---

## 2. ゲーム進行フロー

### 2.1 局の開始

```
1. 山牌生成: 136枚をシャッフル
2. 配牌: 各プレイヤーに13枚配布
3. 王牌設定:
   - ドラ表示牌: 1枚（カンで最大5枚まで増加）
   - 裏ドラ: リーチ和了時に公開
   - 嶺上牌: カン時に補充する牌（4枚）
4. 親（東家）から開始
```

### 2.2 ターンの流れ

```
自分のターン:
1. ツモ: 山から1枚引く
2. 手牌が14枚になる
3. 和了判定 → ツモ可能なら選択
4. リーチ判定 → 門前テンパイなら選択可能
5. 打牌: 1枚捨てる

相手のターン:
1. 相手がツモ・打牌
2. ロン判定 → 和了牌なら選択
3. 鳴き判定 → ポン/チー/カン可能なら選択
4. スキップなら自分のターンへ
```

### 2.3 フェーズ定義

```javascript
GAME_PHASE = {
  WAITING: 'waiting',         // 待機中
  DEALING: 'dealing',         // 配牌中
  PLAYER_TURN: 'player_turn', // プレイヤーツモ
  PLAYER_DISCARD: 'player_discard', // プレイヤー打牌
  PLAYER_CALL: 'player_call', // 鳴き選択
  OPPONENT_TURN: 'opponent_turn', // 相手ターン
  ROUND_END: 'round_end',     // 局終了
  GAME_END: 'game_end'        // ゲーム終了
}
```

---

## 3. 役一覧

### 3.1 1翻役

| 役名 | 条件 | 門前 |
|------|------|------|
| リーチ | 門前テンパイで宣言+1000点 | 必須 |
| 一発 | リーチ後1巡以内に和了 | 必須 |
| 門前清自摸和 | 門前でツモ和了 | 必須 |
| 断幺九(タンヤオ) | 中張牌のみで構成 | 不要 |
| 平和(ピンフ) | 順子のみ+役牌以外の雀頭+両面待ち | 必須 |
| 一盃口 | 同じ順子が2組 | 必須 |
| 役牌 | 三元牌/場風/自風の刻子 | 不要 |
| 嶺上開花 | カン後の嶺上牌でツモ | 不要 |
| 槍槓 | 相手の加槓牌でロン | 不要 |
| 海底撈月 | 最後のツモで和了 | 不要 |
| 河底撈魚 | 最後の捨て牌でロン | 不要 |

### 3.2 2翻役

| 役名 | 条件 | 食い下がり |
|------|------|------|
| ダブルリーチ | 最初の打牌でリーチ | - |
| 三色同順 | 3種の数牌で同じ順子 | 1翻 |
| 一気通貫 | 同種の123,456,789 | 1翻 |
| 混全帯幺九 | 全面子と雀頭に么九牌 | 1翻 |
| 対々和 | 4刻子+雀頭 | なし |
| 三暗刻 | 暗刻3組 | なし |
| 三色同刻 | 3種で同じ数の刻子 | なし |
| 三槓子 | 槓子3組 | なし |
| 混老頭 | 老頭牌と字牌のみ | なし |
| 小三元 | 三元牌2刻子+1雀頭 | なし |
| 七対子 | 7種の対子 | - |

### 3.3 3翻以上

| 役名 | 翻数 | 食い下がり |
|------|------|------|
| 混一色 | 3翻 | 2翻 |
| 純全帯幺九 | 3翻 | 2翻 |
| 二盃口 | 3翻 | - |
| 清一色 | 6翻 | 5翻 |

### 3.4 役満

| 役名 | 倍率 | 条件 |
|------|------|------|
| 国士無双 | 1倍 | 13種の么九牌+1枚 |
| 国士無双十三面 | 2倍 | 13種1枚ずつで待ち |
| 四暗刻 | 1倍 | 暗刻4組 |
| 四暗刻単騎 | 2倍 | 4暗刻+単騎待ち |
| 大三元 | 1倍 | 三元牌3刻子 |
| 小四喜 | 1倍 | 風牌3刻子+1雀頭 |
| 大四喜 | 2倍 | 風牌4刻子 |
| 字一色 | 1倍 | 字牌のみ |
| 清老頭 | 1倍 | 老頭牌のみ |
| 緑一色 | 1倍 | 2,3,4,6,8索+發のみ |
| 九蓮宝燈 | 1倍 | 1112345678999+1枚 |
| 純正九蓮宝燈 | 2倍 | ↑で9面待ち |
| 四槓子 | 1倍 | 槓子4組 |
| 天和 | 1倍 | 親の配牌で和了 |
| 地和 | 1倍 | 子の第一ツモで和了 |

---

## 4. 点数計算

### 4.1 符計算

```
基本符(副底): 20符

加算符:
- 門前ロン: +10符
- ツモ(平和以外): +2符

面子符:
           中張牌  老頭牌/字牌
明刻       2符     4符
暗刻       4符     8符
明槓       8符     16符
暗槓       16符    32符

雀頭符:
- 三元牌: +2符
- 場風/自風: 各+2符

待ち符:
- 単騎/嵌張/辺張: +2符
- 両面/双碰: 0符

特例:
- 七対子: 一律25符
- 平和ツモ: 一律20符
- 切り上げ: 10符単位
```

### 4.2 点数表

```
基本点 = 符 × 2^(翻+2)

子のロン:
1翻30符=1000点, 40符=1300点
2翻30符=2000点, 40符=2600点
3翻30符=3900点, 40符=5200点
4翻30符=7700点

満貫以上:
満貫(5翻): 子8000点, 親12000点
跳満(6-7翻): 子12000点, 親18000点
倍満(8-10翻): 子16000点, 親24000点
三倍満(11-12翻): 子24000点, 親36000点
役満: 子32000点, 親48000点
```

---

## 5. ドラシステム

### 5.1 ドラ表示牌からドラを特定

```javascript
function getDoraFromIndicator(indicator) {
  if (indicator.type === 'honor') {
    // 風牌: 東→南→西→北→東
    if (indicator.value <= 4) {
      return { type: 'honor', value: (indicator.value % 4) + 1 };
    }
    // 三元牌: 白→發→中→白
    return { type: 'honor', value: ((indicator.value - 5 + 1) % 3) + 5 };
  }
  // 数牌: 9→1に循環
  return { type: indicator.type, value: (indicator.value % 9) + 1 };
}
```

### 5.2 ドラの種類

```
- 表ドラ: 常に公開
- 裏ドラ: リーチ和了時のみ公開
- カンドラ: カン成立時に追加公開
- カン裏ドラ: リーチ和了時のみ公開
- 赤ドラ: 5の赤牌は常に+1翻
```

---

## 6. 鳴き（副露）

### 6.1 ポン
```
条件: 手牌に同じ牌が2枚ある
対象: 誰の捨て牌でも可
結果: 刻子として晒す、門前解除
```

### 6.2 チー
```
条件: 手牌に連続する牌が2枚ある
対象: 上家の捨て牌のみ
結果: 順子として晒す、門前解除
```

### 6.3 カン
```
種類:
- 暗槓: 手牌4枚、門前維持
- 大明槓: 手牌3枚+他家の捨て牌
- 加槓: ポン済みの刻子+ツモ牌

共通処理:
1. カンドラ追加
2. 嶺上牌をツモ
3. 1枚捨てる
```

---

## 7. AI実装

### 7.1 打牌選択

```javascript
function selectDiscard(hand, gameState) {
  // 1. 向聴数を下げる牌を優先
  // 2. 安全度を考慮（相手リーチ時）
  // 3. 不要牌（孤立牌）を優先
  // 4. 難易度に応じたミス確率

  const candidates = hand.map(tile => ({
    tile,
    score: evaluateDiscard(tile, hand, gameState)
  }));

  candidates.sort((a, b) => b.score - a.score);

  // ミス確率で上位からランダム選択
  if (Math.random() < missRate) {
    return candidates[Math.floor(Math.random() * 3)].tile;
  }
  return candidates[0].tile;
}
```

### 7.2 安全牌判定

```javascript
function getSafetyScore(tile, opponentDiscards, opponentRiichi) {
  if (!opponentRiichi) return 100;

  // 現物: 完全安全
  if (isGenbutsu(tile, opponentDiscards)) return 100;

  // スジ: 比較的安全
  if (isSuji(tile, opponentDiscards)) return 75;

  // 字牌: やや安全
  if (tile.type === 'honor') return 50;

  // 端牌(1,9): やや安全
  if (tile.value === 1 || tile.value === 9) return 55;

  // 中張牌(4,5,6): 最も危険
  if (tile.value >= 4 && tile.value <= 6) return 20;

  return 40;
}
```

### 7.3 難易度設定

```javascript
DIFFICULTY_SETTINGS = {
  easy:    { missRate: 0.30, name: '初級' },
  normal:  { missRate: 0.15, name: '中級' },
  hard:    { missRate: 0.05, name: '上級' },
  extreme: { missRate: 0.00, name: '鬼級' }
}
```

---

## 8. 向聴数計算

### 8.1 通常形

```
向聴数 = 8 - 2×面子数 - 塔子数 - 雀頭数

塔子: 対子(XX)、両面(XY)、嵌張(X_Y)
-1 = 和了
0 = テンパイ
1 = 1向聴
...
```

### 8.2 七対子

```
向聴数 = 6 - 対子数

補正: 同じ牌4枚は対子1組としてカウント
```

### 8.3 国士無双

```
向聴数 = 13 - 所持么九牌種類数 - (対子があれば1)
```

---

## 9. 和了判定アルゴリズム

```javascript
function isWinningHand(hand) {
  if (hand.length !== 14) return false;

  // 特殊形
  if (isKokushi(hand)) return true;
  if (isChiitoitsu(hand)) return true;

  // 通常形: 4面子1雀頭
  return isNormalWin(hand);
}

function isNormalWin(hand) {
  const counts = countTiles(hand);

  // 雀頭候補を探索
  for (const [key, count] of Object.entries(counts)) {
    if (count >= 2) {
      const remaining = {...counts};
      remaining[key] -= 2;
      if (canFormMelds(remaining, 4)) return true;
    }
  }
  return false;
}

function canFormMelds(counts, needed) {
  if (needed === 0) return allZero(counts);

  const firstKey = findFirstNonZero(counts);
  if (!firstKey) return needed === 0;

  const {type, value} = parseKey(firstKey);

  // 刻子を試す
  if (counts[firstKey] >= 3) {
    counts[firstKey] -= 3;
    if (canFormMelds(counts, needed - 1)) return true;
    counts[firstKey] += 3;
  }

  // 順子を試す（数牌のみ）
  if (type !== 'honor' && value <= 7) {
    const k2 = `${type}-${value + 1}`;
    const k3 = `${type}-${value + 2}`;
    if (counts[k2] >= 1 && counts[k3] >= 1) {
      counts[firstKey]--; counts[k2]--; counts[k3]--;
      if (canFormMelds(counts, needed - 1)) return true;
      counts[firstKey]++; counts[k2]++; counts[k3]++;
    }
  }

  return false;
}
```

---

## 10. 推奨ファイル構成

```
src/
├── lib/mahjong/
│   ├── tiles.js      # 牌システム（生成、シャッフル、ソート）
│   ├── hand.js       # 手牌評価（和了判定、テンパイ、向聴数）
│   ├── yaku.js       # 役判定（全役の判定ロジック）
│   ├── scoring.js    # 点数計算（符計算、点数計算）
│   ├── ai.js         # AI打牌ロジック
│   ├── game.js       # ゲームエンジン（状態管理、進行）
│   └── index.js      # エクスポート
├── stores/
│   └── gameStore.js  # グローバル状態管理
├── components/
│   └── MahjongScreen.jsx  # UI実装
└── App.jsx
```

---

## 11. 開発時の注意点

### 11.1 バグが起きやすい箇所

1. **副露時の手牌枚数**: 副露があると手牌は13枚未満
2. **和了判定の副露考慮**: 副露がある場合は部分判定が必要
3. **ドラ表示牌とドラの混同**: 表示牌+1がドラ
4. **フリテン判定**: 自分の捨て牌に待ち牌があるとロン不可
5. **カン後の処理順**: カンドラ追加→嶺上ツモ→打牌

### 11.2 テストすべき項目

```
- 全役の正常判定
- 役の複合（ドラ+リーチ+一発など）
- 副露ありの和了判定
- 流局時のノーテン罰符
- カンドラの正常追加
- AI打牌の妥当性
```

---

## 12. プレイヤー支援機能（アシスト・チート）

麻雀ゲームで一般的に実装されるプレイヤー支援機能です。

### 12.1 情報表示系

#### 向聴数表示
```
常に現在の向聴数を表示
-1 = 和了
0 = テンパイ（強調表示推奨）
1〜 = N向聴
```

#### 待ち牌表示
```
テンパイ時に待ち牌を一覧表示
残り枚数も表示すると親切
```

#### ドラ牌ハイライト
```
手牌内のドラ牌を視覚的に強調（金色の枠など）
```

### 12.2 打牌アシスト

```javascript
// 最適な捨て牌を計算してハイライト表示
function getRecommendedDiscard(hand, gameState) {
  const result = selectDiscard(hand, {
    opponentDiscards: gameState.opponentDiscards,
    opponentRiichi: gameState.opponentRiichi,
    visibleTiles: gameState.visibleTiles
  });
  return result.tile;  // この牌を緑色でハイライト
}
```

### 12.3 振り込み防止（危険牌表示）

```javascript
// 相手リーチ時に危険牌をハイライト
function getDangerLevel(tile, gameState) {
  const safety = getSafetyScore(tile,
    gameState.opponentDiscards,
    gameState.opponentRiichi,
    gameState.visibleTiles
  );

  if (safety >= 90) return 'safe';      // 安全（表示なし）
  if (safety >= 70) return 'caution';   // 注意（黄色）
  if (safety >= 50) return 'warning';   // 警告（オレンジ）
  return 'danger';                       // 危険（赤色＋警告アイコン）
}
```

### 12.4 自動和了

```javascript
// ツモ/ロンできる時に自動で和了
autoWin: true

// 実装例
if (canTsumo && autoWin) {
  game.playerTsumo();
}
if (canRon && autoWin) {
  game.playerRon();
}
```

### 12.5 相手の手牌透視

```javascript
// 相手の手牌を表示（チート機能）
xrayEnabled: true

// 通常: 相手の手牌は裏向き
// 透視ON: 相手の実際の手牌を表示
// 相手のテンパイ状態・待ち牌も表示可能
```

### 12.6 ツモ牌選択

```javascript
// 次にツモる牌を選択できる（チート機能）
function selectNextTile(tile) {
  const index = game.wall.findIndex(t =>
    t.type === tile.type && t.value === tile.value
  );
  if (index !== -1) {
    const selected = game.wall.splice(index, 1)[0];
    game.wall.unshift(selected);  // 山の先頭に移動
  }
}
```

### 12.7 UI実装のポイント

```
- アシスト機能はON/OFF切り替え可能にする
- 設定は永続化（localStorage）する
- 難易度と連動させても良い（初級は全ON、上級は全OFFなど）
- チート機能は明確に「チート」とラベル付けする
```

---

## 13. 汎用ゲーム設定

### 13.1 難易度設定

```javascript
DIFFICULTY_LEVELS = {
  easy:    { name: '初級', description: '初心者向け。AIがミスしやすい' },
  normal:  { name: '中級', description: '標準。バランスの取れた難易度' },
  hard:    { name: '上級', description: '上級者向け。AIが強い' },
  extreme: { name: '鬼級', description: '最強AI。ミスしない' }
}
```

### 13.2 麻雀ルールオプション

```javascript
RULE_OPTIONS = {
  startScore: 25000,    // 開始点数（25000 or 30000）
  akaDora: true,        // 赤ドラあり/なし
  kuitan: true,         // 喰いタンあり/なし
  riichi: true,         // リーチあり/なし
  ippatsu: true,        // 一発あり/なし
  uraDora: true,        // 裏ドラあり/なし
  atozuke: true         // 後付けあり/なし
}
```

### 13.3 画面構成（基本レイアウト）

```
┌─────────────────────────────────────────────────────────┐
│                      ヘッダー                           │
├─────────┬─────────────────────────────┬─────────────────┤
│         │                             │                 │
│左パネル │        ゲームボード          │   右パネル      │
│(設定等) │    (手牌、捨て牌、ドラ)      │ (キャラ画像等) │
│         │                             │                 │
└─────────┴─────────────────────────────┴─────────────────┘
```

### 13.4 永続化すべきデータ

```javascript
PERSIST_DATA = {
  // 進行状況
  unlockedContent: [],    // 解放済みコンテンツ
  viewedCGs: [],          // 閲覧済みCG
  completedEndings: [],   // 到達済みエンディング

  // 統計
  statistics: {
    totalGames: 0,
    wins: 0,
    losses: 0
  },

  // 設定
  settings: {
    volume: { master: 1.0, bgm: 0.8, se: 1.0 },
    difficulty: 'normal'
  }
}
```

### 13.5 標準的な機能

- **ギャラリーモード**: 閲覧済みCGを後から見返せる
- **エンディングリスト**: どのエンディングを見たか確認できる
- **設定画面**: 音量、難易度などを変更できる
- **オートセーブ**: ゲームを閉じても進行状況が保存される

### 13.6 演出効果

```
標準的なエフェクト:
- ツモ: 金色のエフェクト + 「ツモ！」表示
- ロン: 赤色のエフェクト + 「ロン！」表示
- リーチ: 水色のエフェクト + 「リーチ！」表示
- ポン/チー: 対応色のエフェクト

BGM/SE:
- タイトルBGM
- 対局中BGM
- 勝利/敗北ジングル
- 牌を切る音、ツモ音、鳴き音など
```

---

## 14. 拡張ポイント

麻雀ゲームをカスタマイズする際の拡張ポイント：

1. **勝利条件**: 3本先取、点数制、東風戦/半荘戦
2. **特殊ルール**: 赤ドラあり/なし、喰いタン、後付け
3. **対戦形式**: 2人打ち、4人打ち、CPU戦、オンライン
4. **演出**: エフェクト、ボイス、BGM
5. **UI**: 牌のデザイン、テーマカラー
