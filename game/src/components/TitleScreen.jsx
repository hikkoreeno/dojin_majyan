// src/components/TitleScreen.jsx
import React from 'react';
import useGameStore, { SCREENS } from '../stores/gameStore.js';
import './TitleScreen.css';

const TitleScreen = () => {
  const { setScreen, startNewGame } = useGameStore();

  const handleStart = () => {
    startNewGame();
    setScreen(SCREENS.NOVEL);
  };

  return (
    <div className="title-screen">
      <div className="title-bg-overlay" />
      <div className="title-content">
        <div className="title-school-badge">聖華学園 学園祭</div>
        <h1 className="title-main">脱衣麻雀</h1>
        <p className="title-sub">～女学園祭の裏出し物～</p>
        <div className="title-decoration">◆ ◇ ◆</div>
        <button className="title-btn-start" onClick={handleStart}>
          ゲームスタート
        </button>
        <p className="title-warning">※このゲームはフィクションです。18歳未満の方はプレイできません。</p>
      </div>
    </div>
  );
};

export default TitleScreen;
