// src/lib/audioManager.js

const AUDIO_PATHS = {
  BGM: '/audio/majyan_background music.mp3',
  TILE_HIT: '/audio/majan_tile_hit.mp3',
  POINT_STICK: '/audio/majan_point_stick.mp3',
  POINT_STICK_TAKE: '/audio/majan_point_stick_take.mp3',
};

class AudioManager {
  constructor() {
    this.bgm = null;
    this.isMuted = false;
    this.seVolume = 0.5;
    this.bgmVolume = 0.2; // 控えめなボリューム
  }

  // BGM Playback
  playBGM() {
    if (this.bgm) return;
    this.bgm = new Audio(AUDIO_PATHS.BGM);
    this.bgm.loop = true;
    this.bgm.volume = this.bgmVolume;
    this.bgm.play().catch(e => console.warn('BGM play failed:', e));
  }

  stopBGM() {
    if (this.bgm) {
      this.bgm.pause();
      this.bgm = null;
    }
  }

  setVolume(v) {
    this.bgmVolume = v;
    this.seVolume = v;
    if (this.bgm) this.bgm.volume = v;
  }

  // Sound Effects
  playSE(name) {
    const path = AUDIO_PATHS[name];
    if (!path) return;
    const ad = new Audio(path);
    ad.volume = this.seVolume;
    ad.play().catch(e => console.warn('SE play failed:', e));
  }
}

export const audioManager = new AudioManager();
