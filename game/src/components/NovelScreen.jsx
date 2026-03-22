// src/components/NovelScreen.jsx
import React, { useState } from 'react';
import useGameStore, { SCREENS } from '../stores/gameStore.js';
import './NovelScreen.css';

const SCENES = [
  {
    image: '/characters/chara1/chara1_01_clothed.png',
    speaker: '桜庭 あかり',
    text: 'いらっしゃい、外部生くん。\n旧校舎の裏出し物へようこそ。',
  },
  {
    image: '/characters/chara1/chara1_01_clothed.png',
    speaker: '桜庭 あかり',
    text: 'ここは完全招待制の「脱衣麻雀クラブ」よ。\n参加費は3,000円。勝てば賞金と…ご褒美つき。',
  },
  {
    image: '/characters/chara1/chara1_01_clothed.png',
    speaker: '桜庭 あかり',
    text: 'ルールは簡単よ――あなたが3本先取したら私が脱ぐ。\nでも私が勝ったら…ここで見たこと、全部バラすから♪',
  },
  {
    image: '/characters/chara1/chara1_01_clothed.png',
    speaker: '桜庭 あかり',
    text: 'さあ、挑戦する？\nあはは、外部生が来るなんて珍しいわね。楽しんでいってね！',
  },
];

const NovelScreen = () => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const { setScreen } = useGameStore();

  const scene = SCENES[sceneIdx];
  const isLast = sceneIdx === SCENES.length - 1;

  const handleNext = () => {
    if (isLast) {
      setScreen(SCREENS.DICE);
    } else {
      setSceneIdx(i => i + 1);
    }
  };

  return (
    <div className="novel-screen" onClick={handleNext}>
      <div className="novel-bg" />
      <div className="novel-char-area">
        <img
          className="novel-char-img"
          src={scene.image}
          alt="キャラクター"
          onError={e => { e.target.style.display = 'none'; }}
        />
      </div>
      <div className="novel-textbox">
        <div className="novel-speaker">{scene.speaker}</div>
        <p className="novel-text">{scene.text.split('\n').map((l, i) => <span key={i}>{l}<br /></span>)}</p>
        <div className="novel-next-hint">{isLast ? '対局へ ▶' : 'クリックで次へ ▶'}</div>
      </div>
    </div>
  );
};

export default NovelScreen;
