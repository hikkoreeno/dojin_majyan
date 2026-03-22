// src/components/MahjongScreen.jsx
import React, { useEffect, useRef } from 'react';
import useGameStore, { GAME_PHASE } from '../stores/gameStore.js';
import { calculateShanten, getWaitingTiles, isWinningHand } from '../lib/mahjong/hand.js';
import { getSafetyScore, selectDiscard } from '../lib/mahjong/ai.js';
import './MahjongScreen.css';

// ---- Tile rendering ----
function getTileText(t) {
  if (!t) return '';
  if (t.type === 'honor') {
    return ['', '東', '南', '西', '北', '白', '發', '中'][t.value] || '';
  }
  if (t.type === 'man') return ['','一','二','三','四','五','六','七','八','九'][t.value];
  if (t.type === 'pin') return ['','①','②','③','④','⑤','⑥','⑦','⑧','⑨'][t.value];
  if (t.type === 'sou') return String(t.value);
  return '';
}

function isDoraTile(tile, doraIndicators) {
  return doraIndicators.some(ind => {
    if (ind.type === 'honor') {
      const doraVal = ind.value <= 4 ? (ind.value % 4) + 1 : ((ind.value - 5 + 1) % 3) + 5;
      return tile.type === 'honor' && tile.value === doraVal;
    }
    const doraVal = (ind.value % 9) + 1;
    return tile.type === ind.type && tile.value === doraVal;
  });
}

const Tile = ({ tile, onClick, isSelected, isDora, isRecommended, dangerLevel, isDrawn, small }) => {
  const typeClass = `tile-${tile.type}`;
  const classes = [
    'mj-tile',
    small ? 'mj-tile-discard' : 'mj-tile-player',
    typeClass,
    isSelected ? 'selected' : '',
    isDora ? 'mj-tile-dora' : '',
    isRecommended ? 'mj-tile-recommended' : '',
    dangerLevel ? `mj-tile-danger-${dangerLevel}` : '',
    isDrawn ? 'drawn' : '',
    tile.isRed ? 'mj-tile-red' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={classes} onClick={() => onClick && onClick(tile.id)}>
      {isDora && !small && <span className="mj-dora-star">★</span>}
      <span className="mj-tile-face">{getTileText(tile)}</span>
    </div>
  );
};

const BackTile = ({ small }) => (
  <div className={`mj-tile mj-tile-back ${small ? 'mj-tile-discard' : 'mj-tile-player'}`} />
);

// ---- RoundResult overlay ----
const RoundResultOverlay = () => {
  const { roundResult, dismissRoundResult } = useGameStore();
  if (!roundResult) return null;

  const isPlayerWin = roundResult.type === 'player_win';
  const isDraw = roundResult.type === 'draw';

  return (
    <div className="mj-result-overlay" onClick={dismissRoundResult}>
      <div className={`mj-result-box ${isPlayerWin ? 'win' : isDraw ? 'draw' : 'lose'}`}>
        {isDraw ? (
          <h3 className="mj-result-title">流局</h3>
        ) : (
          <>
            <h3 className="mj-result-title">
              {isPlayerWin
                ? (roundResult.winType === 'tsumo' ? 'ツモ！' : 'ロン！')
                : (roundResult.winType === 'tsumo' ? '相手のツモ' : '相手のロン')}
            </h3>
            {roundResult.rankName && (
              <div className="mj-result-rank">{roundResult.rankName}</div>
            )}
            <div className="mj-result-yaku">
              {roundResult.yaku && roundResult.yaku.map((y, i) => (
                <div key={i} className="mj-result-yaku-row">
                  <span>{y.name}</span><span>{y.han}翻</span>
                </div>
              ))}
            </div>
            <div className="mj-result-score">
              {roundResult.han}翻 {roundResult.fu}符 ―
              <strong> {roundResult.score.toLocaleString()}点</strong>
            </div>
          </>
        )}
        <div className="mj-result-next">タップして次へ ▶</div>
      </div>
    </div>
  );
};

// ---- Call Modal ----
const CallModal = () => {
  const { callInfo, playerRon, playerPon, playerSkipCall } = useGameStore();
  if (!callInfo) return null;
  return (
    <div className="mj-call-modal-bg">
      <div className="mj-call-modal">
        <div className="mj-call-title">🀄 鳴けます！</div>
        <div className="mj-call-target">
          <Tile tile={callInfo.tile} />
        </div>
        <div className="mj-call-buttons">
          {callInfo.canRon && (
            <button className="mj-call-btn ron" onClick={playerRon}>ロン</button>
          )}
          {callInfo.canPon && (
            <button className="mj-call-btn pon" onClick={playerPon}>ポン</button>
          )}
          <button className="mj-call-btn skip" onClick={playerSkipCall}>スキップ</button>
        </div>
      </div>
    </div>
  );
};

// ---- Main Screen ----
const MahjongScreen = () => {
  const {
    phase, playerHand, opponentHand,
    playerDiscards, opponentDiscards,
    playerMelds, opponentMelds,
    doraIndicators, playerScore, opponentScore,
    playerWins, opponentWins,
    message, callInfo, roundResult, opponentTenpai,
    selectedTileId, selectTile,
    playerDiscard, playerTsumo,
    settings, toggleSetting,
    getCharImage,
  } = useGameStore();

  const canDiscard = phase === GAME_PHASE.PLAYER_DISCARD && !callInfo && !roundResult;
  const canTsumo = canDiscard && playerHand.length === 14 && isWinningHand(playerHand, playerMelds);

  // 向聴数
  const hand13 = playerHand.length >= 14 ? playerHand.slice(0, -1) : playerHand;
  const shanten = calculateShanten(hand13, playerMelds);
  const waits = shanten === 0 ? getWaitingTiles(hand13, playerMelds) : [];

  // 推奨打牌（アシスト）
  let recommendedId = null;
  if (settings.discardAssist && canDiscard) {
    const best = selectDiscard(playerHand, {
      opponentDiscards, opponentRiichi: false, missRate: 0
    });
    recommendedId = best?.id;
  }

  const handleTileClick = (id) => {
    if (!canDiscard) return;
    if (selectedTileId === id) {
      playerDiscard(id);
    } else {
      selectTile(id);
    }
  };

  const charImage = getCharImage();

  const shantenText = shanten === -1 ? '和了' : shanten === 0 ? 'テンパイ！' : `${shanten}向聴`;

  const showTsumo = canDiscard && isWinningHand(playerHand, playerMelds);

  return (
    <div className="mj-screen">
      {/* Header */}
      <header className="mj-header">
        <div className="mj-header-left">
          <span className="mj-char-name">あかり</span>
          <span className="mj-score opp">{opponentScore.toLocaleString()}点</span>
        </div>
        <div className="mj-round-info">東 1 局</div>
        <div className="mj-header-right">
          <span className="mj-char-name player">あなた</span>
          <span className="mj-score player">{playerScore.toLocaleString()}点</span>
        </div>
      </header>

      {/* Sub header */}
      <div className="mj-subheader">
        <span>あなた <b className="win-count">{playerWins}</b>勝</span>
        <span className="mj-subheader-sep">｜</span>
        <span>あかり <b className="win-count opp">{opponentWins}</b>勝</span>
        <span className="mj-subheader-sep">｜</span>
        <span className="mj-subheader-goal">3本先取</span>
      </div>

      {/* Main */}
      <div className="mj-main">
        {/* Left panel */}
        <aside className="mj-left-panel">
          <div className="mj-shanten-box" data-tenpai={shanten === 0}>
            <div className="mj-shanten-label">向聴数</div>
            <div className="mj-shanten-value">{shantenText}</div>
            {shanten === 0 && waits.length > 0 && (
              <div className="mj-waits">
                {waits.map((w, i) => (
                  <span key={i} className={`mj-wait-tile tile-${w.type}`}>
                    {getTileText(w)}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mj-cheat-panel">
            <div className="mj-cheat-header">⚙ アシスト</div>
            {[
              { key: 'discardAssist', label: '💡 打牌アシスト' },
              { key: 'xray', label: '👁 透視' },
              { key: 'autoWin', label: '🀄 自動和了' },
            ].map(({ key, label }) => (
              <div
                key={key}
                className={`mj-cheat-item ${settings[key] ? 'active' : ''}`}
                onClick={() => toggleSetting(key)}
              >
                {label} {settings[key] ? 'ON' : 'OFF'}
              </div>
            ))}
          </div>

          {opponentTenpai && (
            <div className="mj-opponent-tenpai-alert">
              <span className="mj-alert-icon">⚠</span> 相手テンパイ
            </div>
          )}
        </aside>

        {/* Board */}
        <section className="mj-board">
          <span className="mj-corner top-left">◇</span>
          <span className="mj-corner top-right">◇</span>

          {/* Opponent hand */}
          <div className="mj-opponent-area">
            <div className={`mj-hand mj-opponent-hand ${settings.xray ? 'xray-active' : ''}`}>
              {opponentHand.map((t, i) => (
                settings.xray
                  ? <Tile key={t.id} tile={t} small={false} />
                  : <BackTile key={i} />
              ))}
            </div>
            {opponentMelds.length > 0 && (
              <div className="mj-melds">
                {opponentMelds.map((m, i) => (
                  <div key={i} className="mj-meld">
                    {m.tiles.map((t, j) => <Tile key={j} tile={t} small />)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Opponent discards */}
          <div className="mj-discards-area opp">
            {opponentDiscards.map((t, i) => (
              <Tile key={i} tile={t} small isDora={isDoraTile(t, doraIndicators)} />
            ))}
          </div>

          {/* Center */}
          <div className="mj-center">
            <div className="mj-dora-area">
              <span className="mj-dora-label">★ドラ</span>
              {doraIndicators.map((t, i) => (
                <Tile key={i} tile={t} small />
              ))}
            </div>
            <div className="mj-wall-count">残り {useGameStore.getState().wall?.length || 0} 枚</div>
          </div>

          {/* Player discards */}
          <div className="mj-discards-area player">
            {playerDiscards.map((t, i) => (
              <Tile key={i} tile={t} small isDora={isDoraTile(t, doraIndicators)} />
            ))}
          </div>

          {/* Player hand info */}
          <div className="mj-hand-info">
            {showTsumo && (
              <button className="mj-tsumo-btn" onClick={playerTsumo}>ツモ！</button>
            )}
          </div>

          {/* Player hand */}
          <div className="mj-player-area">
            {playerMelds.length > 0 && (
              <div className="mj-melds">
                {playerMelds.map((m, i) => (
                  <div key={i} className="mj-meld">
                    {m.tiles.map((t, j) => <Tile key={j} tile={t} small />)}
                  </div>
                ))}
              </div>
            )}
            <div className="mj-hand mj-player-hand">
              {playerHand.map((tile, i) => {
                const isLast = i === playerHand.length - 1;
                const danger = settings.dealInPrevention
                  ? (() => {
                      const s = getSafetyScore(tile, opponentDiscards, false);
                      if (s < 30) return 'danger';
                      if (s < 50) return 'warning';
                      return null;
                    })() : null;
                return (
                  <Tile
                    key={tile.id}
                    tile={tile}
                    isSelected={tile.id === selectedTileId}
                    isDora={isDoraTile(tile, doraIndicators)}
                    isRecommended={settings.discardAssist && tile.id === recommendedId}
                    dangerLevel={danger}
                    isDrawn={isLast && playerHand.length === 14}
                    onClick={canDiscard ? handleTileClick : undefined}
                  />
                );
              })}
            </div>
          </div>

          <span className="mj-corner bottom-left">◇</span>
          <span className="mj-corner bottom-right">◇</span>
        </section>

        {/* Right panel: character */}
        <aside className="mj-right-panel">
          <div className="mj-character-frame">
            <div className="mj-character-image">
              <img
                src={charImage}
                alt="あかり"
                onError={e => {
                  e.target.parentElement.innerHTML =
                    '<div class="mj-char-placeholder">あかり</div>';
                }}
              />
            </div>
          </div>
          <div className="mj-strip-indicator">
            {[0, 1, 2].map(i => (
              <div key={i} className={`mj-strip-dot ${playerWins > i ? 'active' : ''}`} />
            ))}
          </div>
          <div className="mj-strip-label">
            {playerWins === 0 ? '制服' : playerWins === 1 ? '下着A' : playerWins >= 2 ? '下着B' : ''}
          </div>
        </aside>
      </div>

      {/* Message bar */}
      <div className="mj-message-bar">{message}</div>

      {/* Modals */}
      <CallModal />
      <RoundResultOverlay />
    </div>
  );
};

export default MahjongScreen;
