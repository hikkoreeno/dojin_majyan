// src/App.jsx
import React from 'react';
import useGameStore, { SCREENS } from './stores/gameStore.js';
import TitleScreen from './components/TitleScreen.jsx';
import NovelScreen from './components/NovelScreen.jsx';
import DiceRollScreen from './components/DiceRollScreen.jsx';
import MahjongScreen from './components/MahjongScreen.jsx';
import EndingScreen from './components/EndingScreen.jsx';
import { audioManager } from './lib/audioManager.js';
import './App.css';

function App() {
  const screen = useGameStore(s => s.screen);

  React.useEffect(() => {
    // Start BGM on Title or Novel screen (first user interaction usually happens here)
    if (screen === SCREENS.TITLE || screen === SCREENS.NOVEL || screen === SCREENS.MAHJONG) {
      audioManager.playBGM();
    }
  }, [screen]);

  return (
    <div className="App">
      {screen === SCREENS.TITLE   && <TitleScreen />}
      {screen === SCREENS.NOVEL   && <NovelScreen />}
      {screen === SCREENS.DICE    && <DiceRollScreen />}
      {screen === SCREENS.MAHJONG && <MahjongScreen />}
      {screen === SCREENS.ENDING  && <EndingScreen />}
    </div>
  );
}

export default App;
