# UI_spec.md - 麻雀画面UIレイアウト仕様

このファイルは麻雀ゲーム画面のレイアウトとUIデザインを完全再現するための仕様書です。

---

## 1. 画面構成

### 1.1 全体レイアウト

```
┌─────────────────────────────────────────────────────────────────┐
│                        ヘッダー                                  │
├─────────────────────────────────────────────────────────────────┤
│                       サブヘッダー                               │
├─────────┬───────────────────────────────────────┬───────────────┤
│         │                                       │               │
│ 左パネル │             ゲームボード              │   右パネル    │
│ (チート) │                                       │ (キャラ画像) │
│         │                                       │               │
├─────────┴───────────────────────────────────────┴───────────────┤
│                      メッセージバー                              │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 サイズ比率

```css
.mj-screen {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.mj-main {
  flex: 1;
  display: flex;
  gap: 0;
}

.mj-left-panel {
  width: min(200px, 15vw);
  min-width: 150px;
}

.mj-board {
  flex: 1;  /* 残りの空間を埋める */
}

.mj-right-panel {
  width: min(684px, 45vw);  /* キャラ画像用に広め */
  min-width: 270px;
}
```

---

## 2. ヘッダー

### 2.1 構成

```
┌───────────────────────────────────────────────────────────────┐
│ [名前] [点数]      東1局           [戻るボタン] [親バッジ]    │
└───────────────────────────────────────────────────────────────┘
```

### 2.2 要素詳細

```css
.mj-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px;
  background: linear-gradient(180deg, rgba(0, 50, 80, 0.8), transparent);
  border-bottom: 1px solid rgba(0, 200, 255, 0.2);
}

.mj-char-name {
  font-size: 1.5rem;
  font-weight: 700;
  color: #00d4ff;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
}

.mj-char-points {
  padding: 4px 12px;
  background: linear-gradient(135deg, #2a7a4a, #1a5a3a);
  border-radius: 20px;
}

.mj-dealer-badge.player {
  background: linear-gradient(135deg, #ff6b6b, #cc4444);
  box-shadow: 0 0 15px rgba(255, 100, 100, 0.4);
}
```

---

## 3. サブヘッダー

### 3.1 構成

```
┌───────────────────────────────────────────────────────────────┐
│ あなた: 25,000 | 相手: 25,000 | +0         勝利条件を確認 ▼   │
└───────────────────────────────────────────────────────────────┘
```

### 3.2 点数表示

```css
.mj-score-player { color: #ff6b9d; }  /* ピンク */
.mj-score-opponent { color: #6bff9d; }  /* 緑 */
.mj-score-diff.positive { color: #6bff9d; }
.mj-score-diff.negative { color: #ff6b6b; }
```

### 3.3 勝利条件ドロップダウン

```
勝利条件を確認 ▼
├ 勝利条件: 3本先取
├ 現在: あなた 1勝 / 相手 0勝
└ 脱衣段階: 下着
```

---

## 4. 左パネル（チート機能）

### 4.1 構成

```
┌─────────────┐
│ Lv 1        │  レベル表示
│ [===---]    │  経験値バー
│ 0/100       │
├─────────────┤
│ ⚙ チート技 ▼│  折りたたみヘッダー
├─────────────┤
│ 🔄 配牌交換  │
│ 👁 透視 OFF │
│ 🎯 ツモ選択  │
│ 🀄 自動和了  │
│ 🛡 振り込み防止│
│ 💡 打牌アシスト│
│ 📱 催眠アプリ │
├─────────────┤
│ ⚠ 相手テンパイ│  警告パネル
│ 待ち: [中]   │
├─────────────┤
│ 向聴数: 2向聴│  ステータス
│ [テンパイ時] │
│ 待ち牌: [一][中]│
└─────────────┘
```

### 4.2 チートアイテムスタイル

```css
.mj-cheat-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  cursor: pointer;
}

.mj-cheat-item.active {
  background: rgba(0, 150, 255, 0.2);
  border: 1px solid rgba(0, 150, 255, 0.3);
}

.mj-cheat-item.special.hypnosis {
  background: linear-gradient(135deg, rgba(255, 50, 150, 0.3), rgba(150, 50, 255, 0.2));
  border: 1px solid rgba(255, 100, 200, 0.5);
  animation: hypnosisPulse 2s ease-in-out infinite;
}
```

### 4.3 相手テンパイ警告

```css
.mj-opponent-tenpai-alert {
  background: linear-gradient(135deg, rgba(255, 50, 50, 0.3), rgba(200, 0, 0, 0.3));
  border: 2px solid rgba(255, 100, 100, 0.5);
  animation: pulse-danger 1s infinite;
}

.mj-alert-icon {
  animation: blink 0.5s infinite;
}
```

---

## 5. ゲームボード

### 5.1 構成

```
┌─────────────────────────────────────────┐
│ ◇                                   ◇  │  コーナー装飾
├─────────────────────────────────────────┤
│         [相手の手牌（裏向き）]          │
│              [相手の副露]               │
├─────────────────────────────────────────┤
│          相手の捨て牌                   │
│    [牌][牌][牌][牌][牌][牌]...         │
├─────────────────────────────────────────┤
│  残り: 70枚  ★ドラ表示牌 [一] 💡      │
├─────────────────────────────────────────┤
│       [リーチ中] [相手リーチ]          │
├─────────────────────────────────────────┤
│          あなたの捨て牌                 │
│    [牌][牌][牌][牌][牌][牌]...         │
├─────────────────────────────────────────┤
│      💡ヒントOFF  2シャンテン          │
├─────────────────────────────────────────┤
│   [牌][牌][牌][牌]...[ツモ牌]          │
│              [プレイヤーの副露]         │
├─────────────────────────────────────────┤
│ ◇                                   ◇  │
└─────────────────────────────────────────┘
```

### 5.2 ボードスタイル

```css
.mj-board {
  flex: 1;
  position: relative;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, rgba(0, 50, 80, 0.3), rgba(0, 30, 50, 0.5));
  border: 1px solid rgba(0, 200, 255, 0.2);
  border-radius: 16px;
}

.mj-corner {
  position: absolute;
  font-size: 1.2rem;
  color: rgba(0, 200, 255, 0.4);
}
```

---

## 6. 牌のデザイン

### 6.1 基本牌

```css
.mj-tile {
  position: relative;
  width: clamp(35px, 3.5vw, 50px);
  height: clamp(47px, 4.7vw, 67px);
  background: linear-gradient(180deg, #f5f5f5, #e0e0e0);
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.mj-tile-face {
  font-size: clamp(1.4rem, 1.5vw, 1.9rem);
  font-weight: 700;
}
```

### 6.2 牌種別カラー

```css
.tile-man { color: #c41e3a; }   /* 萬子: 赤 */
.tile-pin { color: #1e90ff; }   /* 筒子: 青 */
.tile-sou { color: #228b22; }   /* 索子: 緑 */
.tile-honor { color: #333; }    /* 字牌: 黒 */
```

### 6.3 牌の状態

```css
/* プレイヤーの手牌 */
.mj-tile-player {
  width: 50px;
  height: 68px;
}

.mj-tile-player:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 200, 255, 0.3);
}

.mj-tile-player.selected {
  transform: translateY(-15px);
  border: 2px solid #ffd700;
  box-shadow: 0 15px 30px rgba(0, 0, 0, 0.5), 0 0 30px rgba(255, 200, 0, 0.5);
}

/* ツモ牌（最後の牌） */
.mj-tile-player.drawn {
  margin-left: 15px;
}

/* 裏向き（相手の手牌） */
.mj-tile-back {
  background: linear-gradient(135deg, #2a6a4a, #1a4a3a);
  border: 2px solid #3a8a5a;
}

/* 捨て牌 */
.mj-tile-discard {
  width: 28px;
  height: 38px;
}
```

### 6.4 特殊効果

```css
/* 赤ドラ */
.mj-tile-red .mj-tile-face {
  color: #ff3333 !important;
  text-shadow: 0 0 5px rgba(255, 0, 0, 0.5);
}

/* ドラ牌 */
.mj-tile-dora {
  border: 2px solid #ffd700;
  box-shadow: 0 0 15px rgba(255, 215, 0, 0.6), 0 0 30px rgba(255, 215, 0, 0.3);
  animation: doraGlow 2s ease-in-out infinite;
}

.mj-dora-star {
  position: absolute;
  top: -8px;
  left: -8px;
  font-size: 1rem;
  color: #ffd700;
  animation: starPulse 1s ease-in-out infinite;
}

/* 推奨打牌（緑グロー） */
.mj-tile-recommended {
  border: 2px solid #00ff88;
  box-shadow: 0 0 15px rgba(0, 255, 136, 0.7), 0 0 30px rgba(0, 255, 136, 0.4);
  animation: recommendedGlow 1.5s ease-in-out infinite;
}

.mj-tile-recommended::after {
  content: '推奨';
  position: absolute;
  bottom: -18px;
  font-size: 0.6rem;
  color: #00ff88;
  background: rgba(0, 0, 0, 0.8);
  padding: 2px 6px;
  border-radius: 4px;
}

/* 危険牌 */
.mj-tile-danger-danger {
  box-shadow: inset 0 0 10px rgba(255, 50, 50, 0.4), 0 0 15px rgba(255, 50, 50, 0.4);
  animation: dangerPulse 1s ease-in-out infinite;
}

.mj-danger-icon {
  position: absolute;
  top: -8px;
  right: -8px;
  font-size: 0.9rem;
  color: #ff4444;
  animation: dangerIconPulse 0.8s ease-in-out infinite;
}
```

### 6.5 透視モード

```css
.mj-opponent-hand.xray-active::before {
  content: '👁 透視中';
  position: absolute;
  top: -25px;
  color: #e040fb;
  background: rgba(156, 39, 176, 0.3);
  padding: 2px 10px;
  border-radius: 10px;
}

.mj-tile-xray {
  background: linear-gradient(180deg, #ffe4f3, #ffd0e8);
  border: 2px solid #e040fb;
  box-shadow: 0 0 10px rgba(224, 64, 251, 0.5);
}
```

---

## 7. 右パネル（キャラクター）

### 7.1 構成

```
┌─────────────────┐
│                 │
│                 │
│   キャラ画像     │
│                 │
│                 │
├─────────────────┤
│  ● ● ○          │  脱衣インジケーター
└─────────────────┘
```

### 7.2 キャラクターフレーム

```css
.mj-character-frame {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 5;
  max-height: 81vh;
  padding: 4px;
  border-radius: 16px;
  background: linear-gradient(135deg,
    rgba(138, 43, 226, 0.6) 0%,
    rgba(75, 0, 130, 0.4) 25%,
    rgba(138, 43, 226, 0.6) 50%,
    rgba(75, 0, 130, 0.4) 75%,
    rgba(138, 43, 226, 0.6) 100%
  );
  background-size: 400% 400%;
  animation: frameGlow 4s ease-in-out infinite;
  box-shadow:
    0 0 20px rgba(138, 43, 226, 0.5),
    0 0 40px rgba(138, 43, 226, 0.3);
}

.mj-character-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  object-position: center top;
  border-radius: 12px;
}
```

### 7.3 脱衣インジケーター

```css
.mj-strip-indicator {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.mj-strip-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgba(100, 100, 100, 0.5);
  border: 2px solid rgba(255, 255, 255, 0.3);
}

.mj-strip-dot.active {
  background: linear-gradient(135deg, #ff6b9d, #e94560);
  border-color: #ff6b9d;
  box-shadow: 0 0 12px rgba(255, 107, 157, 0.7);
  animation: dotPulse 2s ease-in-out infinite;
}
```

---

## 8. モーダル

### 8.1 配牌確認モーダル

```
┌──────────────────────────┐
│          🀄              │
│       配牌確認           │
│   配牌を確認してください   │
│                          │
│    [▶ ゲーム開始]        │
│    [📱催眠アプリ] 役満    │
└──────────────────────────┘
```

```css
.mj-start-modal {
  background: linear-gradient(180deg, #1a3a5a, #0d2a40);
  border: 2px solid rgba(255, 200, 0, 0.5);
  border-radius: 20px;
  padding: 30px 50px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  animation: modalAppear 0.4s ease;
}

.mj-modal-btn.hypnosis {
  background: linear-gradient(135deg, #9c27b0, #6a1b9a);
  border: 1px solid rgba(200, 100, 255, 0.5);
  box-shadow: 0 0 20px rgba(156, 39, 176, 0.4);
  animation: hypnosisBtnPulse 2s ease-in-out infinite;
}

.mj-yakuman-badge {
  background: #ff3366;
  padding: 4px 10px;
  border-radius: 4px;
  font-size: 0.8rem;
}
```

### 8.2 鳴き選択モーダル

```
┌──────────────────────────────────┐
│       ◆                         │
│         🀄 鳴けます！            │
│                                  │
│    対象牌:  [中]                 │
│                                  │
│  (ロン) (ポン) (チー) (×) (鳴かない)│
└──────────────────────────────────┘
```

```css
.mj-call-modal {
  background: linear-gradient(180deg, #0d2a40, #0a1f30);
  border: 2px solid rgba(0, 200, 255, 0.5);
  border-radius: 16px;
  min-width: 500px;
  box-shadow: 0 0 30px rgba(0, 200, 255, 0.2), 0 20px 60px rgba(0, 0, 0, 0.5);
}

.mj-call-btn-circle {
  width: 90px;
  height: 90px;
  border-radius: 50%;
  border: 3px solid transparent;
}

.mj-call-btn-circle.ron {
  background: linear-gradient(180deg, #f44336, #c62828);
  border-color: #ef5350;
  box-shadow: 0 4px 20px rgba(244, 67, 54, 0.4);
}

.mj-call-btn-circle.pon {
  background: linear-gradient(180deg, #4CAF50, #2E7D32);
  border-color: #66BB6A;
}

.mj-call-btn-circle.chi {
  background: linear-gradient(180deg, #2196F3, #1565C0);
  border-color: #42A5F5;
}
```

### 8.3 ツモ選択モーダル

```
┌─────────────────────────────────────┐
│           🎯                        │
│         ツモ選択                    │
│   次にツモりたい牌を選んでください   │
│                                     │
│  萬子 [一][二][三][四][五][六][七][八][九]│
│  筒子 [①][②][③][④][⑤][⑥][⑦][⑧][⑨]│
│  索子 [1][2][3][4][5][6][7][8][9]   │
│  字牌 [東][南][西][北][白][發][中]   │
│                                     │
│         [キャンセル]                │
└─────────────────────────────────────┘
```

```css
.mj-tile-selectable:hover {
  transform: translateY(-5px) scale(1.1);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 200, 255, 0.5);
}
```

---

## 9. エフェクト

### 9.1 和了エフェクト

```css
.mj-effect {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
  pointer-events: none;
}

.mj-effect-text {
  font-size: 5rem;
  font-weight: 900;
  text-shadow: 0 0 30px currentColor, 0 0 60px currentColor;
  animation: effectPop 0.5s ease;
}

.mj-effect-tsumo .mj-effect-text { color: #ffd700; }
.mj-effect-ron .mj-effect-text { color: #ff4444; }
.mj-effect-riichi .mj-effect-text { color: #00d4ff; }
.mj-effect-pon .mj-effect-text { color: #ff6b9d; }
.mj-effect-chi .mj-effect-text { color: #6bff9d; }
```

### 9.2 催眠エフェクト

```css
.mj-effect-hypnosis {
  background: radial-gradient(circle at center,
    rgba(156, 39, 176, 0.3) 0%,
    rgba(75, 0, 130, 0.5) 50%,
    rgba(0, 0, 0, 0.8) 100%);
  animation: hypnosisBackground 2s ease-in-out infinite;
}

.mj-effect-hypnosis .mj-effect-text {
  color: #e040fb;
  animation: hypnosisText 1s ease-in-out infinite;
}

@keyframes hypnosisText {
  0%, 100% {
    opacity: 1;
    transform: scale(1);
    text-shadow: 0 0 30px #e040fb, 0 0 60px #9c27b0;
  }
  50% {
    opacity: 0.7;
    transform: scale(1.1);
    text-shadow: 0 0 50px #e040fb, 0 0 100px #9c27b0;
  }
}
```

---

## 10. 結果画面

### 10.1 和了結果

```
┌──────────────────────────────────┐
│           ツモ！                 │
│                                  │
│  リーチ           1翻           │
│  門前清自摸和     1翻           │
│  ドラ             2翻           │
│                                  │
│       40符 4翻 5200点           │
│           満貫                   │
│                                  │
│       [次の局へ ▶]              │
└──────────────────────────────────┘
```

```css
.mj-result-overlay {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
}

.mj-win-result h3 {
  font-size: 2.5rem;
  color: #ffd700;
  text-shadow: 0 0 20px rgba(255, 200, 0, 0.5);
}

.mj-yakuman {
  font-size: 2rem;
  color: #ff3366;
  text-shadow: 0 0 30px rgba(255, 50, 100, 0.8);
  animation: yakumanPulse 0.5s ease infinite alternate;
}
```

---

## 11. レスポンシブ対応

```css
@media (max-width: 1400px) {
  .mj-right-panel { width: 320px; }
}

@media (max-width: 1200px) {
  .mj-left-panel { width: 160px; }
  .mj-right-panel { width: 280px; }
  .mj-tile-player { width: 40px; height: 55px; }
}

@media (max-width: 900px) {
  .mj-left-panel { display: none; }
  .mj-right-panel { width: 360px; }
  .mj-tile-player { width: 35px; height: 48px; }
}

@media (max-width: 768px) {
  .mj-right-panel { display: none; }
}
```

---

## 12. カラーパレット

### 12.1 メインカラー

```css
:root {
  /* 背景 */
  --bg-primary: #1a2a4a;
  --bg-secondary: #0d1a30;
  --bg-tertiary: #0a1525;

  /* アクセント */
  --accent-cyan: #00d4ff;
  --accent-pink: #ff6b9d;
  --accent-gold: #ffd700;
  --accent-green: #00ff88;
  --accent-red: #ff4444;
  --accent-purple: #9c27b0;

  /* テキスト */
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-muted: rgba(255, 255, 255, 0.4);

  /* 牌 */
  --tile-man: #c41e3a;
  --tile-pin: #1e90ff;
  --tile-sou: #228b22;
  --tile-honor: #333333;
}
```

### 12.2 グラデーション

```css
/* 背景 */
background: linear-gradient(180deg, #1a2a4a 0%, #0d1a30 50%, #0a1525 100%);

/* フレーム */
background: linear-gradient(135deg,
  rgba(138, 43, 226, 0.6),
  rgba(75, 0, 130, 0.4),
  rgba(138, 43, 226, 0.6));

/* ボタン */
background: linear-gradient(135deg, #ffd700 0%, #ff8c00 100%);
```

---

## 13. アニメーション一覧

```css
/* グロー効果 */
@keyframes doraGlow { box-shadow変化 }
@keyframes recommendedGlow { box-shadow変化 }
@keyframes dangerPulse { box-shadow変化 }
@keyframes frameGlow { background-position + box-shadow }

/* スケール効果 */
@keyframes tenpaiPulse { transform: scale(1) <-> scale(1.05) }
@keyframes yakumanPulse { transform: scale(1) <-> scale(1.05) }
@keyframes starPulse { transform: scale(1) <-> scale(1.2) }
@keyframes dotPulse { box-shadow変化 }

/* 点滅効果 */
@keyframes blink { opacity: 1 <-> 0.3 }
@keyframes hypnosisPulse { opacity: 1 <-> 0.7 }

/* 出現効果 */
@keyframes modalAppear { scale(0.9) -> scale(1), translateY(20px) -> 0 }
@keyframes effectPop { scale(0.5) -> scale(1.2) -> scale(1) }
@keyframes messageAppear { translateY(10px) -> 0 }
```
