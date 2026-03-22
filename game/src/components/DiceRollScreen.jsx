// src/components/DiceRollScreen.jsx
import React, { useState, useEffect } from 'react';
import useGameStore, { SCREENS } from '../stores/gameStore.js';
import './DiceRollScreen.css';

const DICE_FACES = ['⚀','⚁','⚂','⚃','⚄','⚅'];

const DiceRollScreen = () => {
  const { setScreen, startRound } = useGameStore();
  const [dice, setDice] = useState([1, 1]);
  const [rolling, setRolling] = useState(false);
  const [result, setResult] = useState(null);

  const rollDice = () => {
    if (rolling) return;
    setRolling(true);
    setResult(null);

    let count = 0;
    const interval = setInterval(() => {
      setDice([Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)]);
      count++;
      if (count >= 15) {
        clearInterval(interval);
        const final = [Math.ceil(Math.random() * 6), Math.ceil(Math.random() * 6)];
        setDice(final);
        const sum = final[0] + final[1];
        const playerFirst = sum % 2 === 0;
        setResult(playerFirst ? 'あなたが親（先攻）！' : '相手が親（先攻）！');
        setRolling(false);
      }
    }, 80);
  };

  const handleStart = () => {
    startRound();
    setScreen(SCREENS.MAHJONG);
  };

  return (
    <div className="dice-screen">
      <div className="dice-bg" />
      <div className="dice-content">
        <h2 className="dice-title">親決め</h2>
        <p className="dice-subtitle">サイコロを振って親を決めます</p>

        <div className="dice-row">
          <span className={`dice-face ${rolling ? 'rolling' : ''}`}>
            {DICE_FACES[dice[0] - 1]}
          </span>
          <span className={`dice-face ${rolling ? 'rolling' : ''}`}>
            {DICE_FACES[dice[1] - 1]}
          </span>
        </div>

        {result && <div className="dice-result">{result}</div>}

        <div className="dice-btn-row">
          {!result && (
            <button className="dice-btn" onClick={rollDice} disabled={rolling}>
              {rolling ? 'サイコロ中...' : 'サイコロを振る'}
            </button>
          )}
          {result && (
            <button className="dice-btn dice-btn-start" onClick={handleStart}>
              対局開始 ▶
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DiceRollScreen;
