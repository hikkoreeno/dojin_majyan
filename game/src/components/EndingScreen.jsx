// src/components/EndingScreen.jsx
import React, { useState } from 'react';
import useGameStore, { SCREENS } from '../stores/gameStore.js';
import './EndingScreen.css';

const WIN_SCENES = [
  { image: '/characters/chara1/chara1_04_nude.png', text: 'や、やるじゃない...\n約束だから、見せてあげる。' },
  { image: '/characters/chara1/chara1_05_sex_missionary.png', text: 'ふふ...外部生くん、意外と強かったじゃない。\nご褒美、ちゃんとあげるから。' },
  { image: '/characters/chara1/chara1_06_sex_doggystyle.png', text: 'んっ...またいつでも来ていいよ？\n次は...私が勝つから。' },
];

const LOSE_SCENES = [
  { image: '/characters/chara1/chara1_01_clothed.png', text: 'ふふ...やっぱり素人ね。\n今日見たこと、全部バラしちゃうかも？' },
  { image: '/characters/chara1/chara1_01_clothed.png', text: 'まあ、秘密にしといてあげる。\nまた来た時はもっと強くなってきてね！' },
];

const EndingScreen = () => {
  const { endingType, setScreen, startNewGame } = useGameStore();
  const [idx, setIdx] = useState(0);
  const isWin = endingType === 'win';
  const scenes = isWin ? WIN_SCENES : LOSE_SCENES;
  const scene = scenes[idx];
  const isLast = idx === scenes.length - 1;

  const handleNext = () => {
    if (isLast) {
      startNewGame();
      setScreen(SCREENS.TITLE);
    } else {
      setIdx(i => i + 1);
    }
  };

  return (
    <div className="ending-screen" onClick={handleNext}>
      <div className={`ending-bg ${isWin ? 'win' : 'lose'}`} />
      <div className="ending-char-area">
        <img
          className="ending-char-img"
          src={scene.image}
          alt=""
          onError={e => { e.target.style.opacity = 0; }}
        />
      </div>
      <div className="ending-textbox">
        <div className="ending-badge">{isWin ? '✨ 勝利エンド' : '💔 敗北エンド'}</div>
        <div className="ending-speaker">桜庭 あかり</div>
        <p className="ending-text">
          {scene.text.split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}
        </p>
        <div className="ending-next-hint">{isLast ? 'タイトルへ戻る ▶' : 'クリックで次へ ▶'}</div>
      </div>
    </div>
  );
};

export default EndingScreen;
