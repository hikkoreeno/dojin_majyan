// src/stores/gameStore.js
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { createTileSet, shuffleTiles, sortHand } from '../lib/mahjong/tiles.js';
import { isWinningHand, calculateShanten, getWaitingTiles } from '../lib/mahjong/hand.js';
import { calculateYaku } from '../lib/mahjong/yaku.js';
import { calculateScore, calculateFu, getRankName } from '../lib/mahjong/scoring.js';
import { selectDiscard } from '../lib/mahjong/ai.js';
import { audioManager } from '../lib/audioManager.js';

export const SCREENS = {
  TITLE: 'title',
  NOVEL: 'novel',
  DICE: 'dice',
  MAHJONG: 'mahjong',
  RESULT: 'result',
  ENDING: 'ending',
};

export const GAME_PHASE = {
  WAITING: 'waiting',
  PLAYER_DISCARD: 'player_discard',
  CALL_WAIT: 'call_wait',
  OPPONENT_TURN: 'opponent_turn',
  ROUND_END: 'round_end',
};

export const DIFFICULTY_SETTINGS = {
  easy:    { missRate: 0.30, name: '初級' },
  normal:  { missRate: 0.15, name: '中級' },
  hard:    { missRate: 0.05, name: '上級' },
  extreme: { missRate: 0.00, name: '鬼級' },
};

const CHAR_IMAGES = [
  '/characters/chara1/chara1_01_clothed.png',
  '/characters/chara1/chara1_02_underwear_a.png',
  '/characters/chara1/chara1_03_underwear_b.png',
  '/characters/chara1/chara1_04_nude.png',
  '/characters/chara1/chara1_05_sex_missionary.png',
  '/characters/chara1/chara1_06_sex_doggystyle.png',
];

const useGameStore = create(
  persist(
    (set, get) => ({
      // 画面
      screen: SCREENS.TITLE,
      setScreen: (screen) => set({ screen }),

      // 対戦成績（3本先取）
      playerWins: 0,
      opponentWins: 0,
      charImageIndex: 0,
      unlockedCGs: [],

      // 設定
      difficulty: 'normal',
      settings: {
        xray: false,
        autoWin: false,
        discardAssist: false,
        dealInPrevention: false,
      },
      setDifficulty: (d) => set({ difficulty: d }),
      toggleSetting: (key) => set(s => ({ settings: { ...s.settings, [key]: !s.settings[key] } })),

      // ゲーム状態
      phase: GAME_PHASE.WAITING,
      wall: [],
      deadWall: [],
      playerHand: [],
      opponentHand: [],
      playerDiscards: [],
      opponentDiscards: [],
      playerMelds: [],
      opponentMelds: [],
      doraIndicators: [],
      playerScore: 25000,
      opponentScore: 25000,
      playerRiichi: false,
      opponentRiichi: false,
      riichiStick: false,
      message: '',
      callInfo: null,   // { canRon, canPon, canChi, chiPatterns, tile }
      roundResult: null, // 和了結果
      opponentTenpai: false,
      selectedTileId: null,

      getCharImage: () => CHAR_IMAGES[get().charImageIndex] || CHAR_IMAGES[0],

      startNewGame: () => {
        set({
          playerWins: 0,
          opponentWins: 0,
          charImageIndex: 0,
          playerScore: 25000,
          opponentScore: 25000,
        });
      },

      startRound: () => {
        const fullWall = shuffleTiles(createTileSet());
        const deadWall = fullWall.splice(0, 14);
        const doraIndicators = [deadWall[0]];
        const playerHand = sortHand(fullWall.splice(0, 13));
        const opponentHand = sortHand(fullWall.splice(0, 13));
        set({
          wall: fullWall,
          deadWall,
          doraIndicators,
          playerHand,
          opponentHand,
          playerDiscards: [],
          opponentDiscards: [],
          playerMelds: [],
          opponentMelds: [],
          playerRiichi: false,
          opponentRiichi: false,
          riichiStick: false,
          phase: GAME_PHASE.WAITING,
          message: '',
          callInfo: null,
          roundResult: null,
          opponentTenpai: false,
          selectedTileId: null,
        });
        // ツモ
        audioManager.playSE('POINT_STICK_TAKE');
        setTimeout(() => get().playerDraw(), 300);
      },

      playerDraw: () => {
        const { wall, playerHand, playerMelds, settings } = get();
        if (wall.length === 0) {
          set({ phase: GAME_PHASE.ROUND_END, message: '流局しました', roundResult: { type: 'draw' } });
          return;
        }
        const nextWall = [...wall];
        const drawn = nextWall.shift();
        const nextHand = [...playerHand, drawn];

        const canTsumo = isWinningHand(nextHand, playerMelds);
        set({
          wall: nextWall,
          playerHand: nextHand,
          phase: GAME_PHASE.PLAYER_DISCARD,
          message: canTsumo ? 'ツモ！ 和了できます' : 'あなたのターン - 牌を選んで捨ててください',
          selectedTileId: drawn.id,
        });

        // 自動和了
        if (canTsumo && settings.autoWin) {
          setTimeout(() => get().playerTsumo(), 300);
        }
      },

      selectTile: (id) => set({ selectedTileId: id }),

      playerDiscard: (tileId) => {
        const { playerHand, playerDiscards, playerMelds, opponentHand, opponentMelds,
                opponentDiscards, playerRiichi, opponentRiichi, doraIndicators, settings } = get();
        const idx = playerHand.findIndex(t => t.id === tileId);
        if (idx === -1) return;

        const nextHand = [...playerHand];
        const discarded = nextHand.splice(idx, 1)[0];

        // リーチ宣言牌の処理
        set({
          playerHand: sortHand(nextHand),
          playerDiscards: [...playerDiscards, discarded],
          phase: GAME_PHASE.OPPONENT_TURN,
          message: '相手のターン...',
          selectedTileId: null,
        });
        audioManager.playSE('TILE_HIT');

        // 相手がロンできるか
        const opponentCanRon = isWinningHand([...opponentHand, discarded], opponentMelds);
        if (opponentCanRon) {
          // 相手AI: 一定確率でロン（難易度依存）
          const { missRate } = DIFFICULTY_SETTINGS[get().difficulty];
          if (Math.random() > missRate) {
            setTimeout(() => get()._opponentRon(discarded), 800);
            return;
          }
        }

        setTimeout(() => get()._opponentTurn(discarded), 800);
      },

      playerTsumo: () => {
        const { playerHand, playerMelds, doraIndicators, playerScore, opponentScore, playerWins, opponentWins } = get();
        const context = {
          isTsumo: true, isMenzen: playerMelds.length === 0,
          isRiichi: get().playerRiichi, isIppatsu: false,
          doraIndicators, roundWind: 1, seatWind: 1,
        };
        const yaku = calculateYaku(playerHand, playerMelds, context);
        const han = yaku.reduce((s, y) => s + y.han, 0);
        const fu = calculateFu(true, playerMelds.length === 0);
        const scoreResult = calculateScore(han, fu, true, true);
        const gained = scoreResult.total || 0;

        const newPlayerWins = playerWins + 1;
        const newCharImage = Math.min(newPlayerWins, 3);

        set({
          playerScore: playerScore + gained,
          opponentScore: opponentScore - gained,
          playerWins: newPlayerWins,
          charImageIndex: newCharImage,
          phase: GAME_PHASE.ROUND_END,
          roundResult: {
            type: 'player_win', winType: 'tsumo',
            yaku, han, fu, score: gained, rankName: getRankName(han, fu)
          },
          message: `ツモ！ ${han}翻${fu}符 ${gained}点`,
        });
        audioManager.playSE('POINT_STICK');
      },

      playerRon: () => {
        const { playerHand, playerMelds, opponentDiscards, doraIndicators,
                playerScore, opponentScore, playerWins } = get();
        const ronTile = opponentDiscards[opponentDiscards.length - 1];
        if (!ronTile) return;
        const hand14 = [...playerHand, ronTile];
        const context = {
          isTsumo: false, isMenzen: playerMelds.length === 0,
          isRiichi: get().playerRiichi, isIppatsu: false,
          doraIndicators, roundWind: 1, seatWind: 1,
        };
        const yaku = calculateYaku(hand14, playerMelds, context);
        const han = yaku.reduce((s, y) => s + y.han, 0);
        const fu = calculateFu(false, playerMelds.length === 0);
        const scoreResult = calculateScore(han, fu, false, false);
        const gained = scoreResult.total || 0;

        const newPlayerWins = playerWins + 1;
        const newCharImage = Math.min(newPlayerWins, 3);

        set({
          playerScore: playerScore + gained,
          opponentScore: opponentScore - gained,
          playerWins: newPlayerWins,
          charImageIndex: newCharImage,
          phase: GAME_PHASE.ROUND_END,
          roundResult: {
            type: 'player_win', winType: 'ron',
            yaku, han, fu, score: gained, rankName: getRankName(han, fu)
          },
          message: `ロン！ ${han}翻${fu}符 ${gained}点`,
          callInfo: null,
        });
        audioManager.playSE('POINT_STICK');
      },

      playerSkipCall: () => {
        set({ callInfo: null });
        setTimeout(() => get().playerDraw(), 300);
      },

      playerPon: () => {
        const { callInfo, playerHand, opponentDiscards, playerMelds } = get();
        if (!callInfo) return;
        const target = callInfo.tile;
        const matching = playerHand.filter(t => t.type === target.type && t.value === target.value);
        if (matching.length < 2) return;
        const newHand = [...playerHand];
        for (let i = 0; i < 2; i++) {
          const ri = newHand.findIndex(t => t.type === target.type && t.value === target.value);
          newHand.splice(ri, 1);
        }
        const meld = { type: 'pon', tiles: [matching[0], matching[1], target] };
        const newDiscards = [...opponentDiscards];
        newDiscards.pop();
        set({
          playerHand: sortHand(newHand),
          playerMelds: [...playerMelds, meld],
          opponentDiscards: newDiscards,
          callInfo: null,
          phase: GAME_PHASE.PLAYER_DISCARD,
          message: 'ポン！ 牌を捨ててください',
        });
      },

      dismissRoundResult: () => {
        const { playerWins, opponentWins } = get();
        if (playerWins >= 3) {
          // 勝利エンディングへ
          set({ screen: SCREENS.ENDING, endingType: 'win' });
        } else if (opponentWins >= 3) {
          set({ screen: SCREENS.ENDING, endingType: 'lose' });
        } else {
          set({ roundResult: null, phase: GAME_PHASE.WAITING });
          setTimeout(() => get().startRound(), 300);
        }
      },

      _opponentTurn: (lastDiscard) => {
        const { wall, opponentHand, opponentMelds, opponentDiscards, playerDiscards,
                playerRiichi, difficulty, playerHand, playerMelds, settings } = get();
        if (wall.length === 0) {
          set({ phase: GAME_PHASE.ROUND_END, message: '流局しました', roundResult: { type: 'draw' } });
          return;
        }
        const nextWall = [...wall];
        const drawn = nextWall.shift();
        const nextHand = [...opponentHand, drawn];

        // ツモ和了判定
        if (isWinningHand(nextHand, opponentMelds)) {
          const { missRate } = DIFFICULTY_SETTINGS[difficulty];
          if (Math.random() > missRate) {
            get()._opponentTsumo(nextHand, nextWall, opponentMelds);
            return;
          }
        }

        // AI打牌
        const discardTile = selectDiscard(nextHand, {
          opponentDiscards: playerDiscards,
          opponentRiichi: playerRiichi,
          missRate: DIFFICULTY_SETTINGS[difficulty].missRate,
        });
        const discardIdx = nextHand.findIndex(t => t.id === discardTile.id);
        nextHand.splice(discardIdx, 1);
        const newOpponentDiscards = [...opponentDiscards, discardTile];

        // テンパイ判定
        const oShanten = calculateShanten(nextHand, opponentMelds);
        const opponentTenpai = oShanten === 0;

        set({
          wall: nextWall,
          opponentHand: sortHand(nextHand),
          opponentDiscards: newOpponentDiscards,
          opponentTenpai,
        });
        audioManager.playSE('TILE_HIT');

        // プレイヤーのロン判定
        const canRon = isWinningHand([...playerHand, discardTile], playerMelds);
        // プレイヤーのポン判定
        const ponCount = playerHand.filter(t => t.type === discardTile.type && t.value === discardTile.value).length;
        const canPon = ponCount >= 2;

        if (canRon || canPon) {
          set({
            callInfo: { canRon, canPon, canChi: false, tile: discardTile },
            message: canRon ? 'ロンできます！' : 'ポンできます！',
          });
        } else {
          set({ message: 'あなたのターン' });
          setTimeout(() => get().playerDraw(), 300);
        }
      },

      _opponentRon: (tile) => {
        const { opponentHand, opponentMelds, doraIndicators, playerScore, opponentScore, opponentWins } = get();
        const context = {
          isTsumo: false, isMenzen: opponentMelds.length === 0,
          isRiichi: get().opponentRiichi, isIppatsu: false,
          doraIndicators, roundWind: 1, seatWind: 1,
        };
        const yaku = calculateYaku([...opponentHand, tile], opponentMelds, context);
        const han = Math.max(yaku.reduce((s, y) => s + y.han, 0), 1);
        const fu = calculateFu(false, opponentMelds.length === 0);
        const scoreResult = calculateScore(han, fu, false, false);
        const lost = scoreResult.total || 1000;

        set({
          playerScore: playerScore - lost,
          opponentScore: opponentScore + lost,
          opponentWins: opponentWins + 1,
          phase: GAME_PHASE.ROUND_END,
          roundResult: {
            type: 'opponent_win', winType: 'ron',
            yaku, han, fu, score: lost, rankName: getRankName(han, fu)
          },
          message: `相手のロン！ ${lost}点の支払い`,
        });
        audioManager.playSE('POINT_STICK');
      },

      _opponentTsumo: (hand, newWall, melds) => {
        const { doraIndicators, playerScore, opponentScore, opponentWins } = get();
        const context = {
          isTsumo: true, isMenzen: melds.length === 0,
          isRiichi: get().opponentRiichi, isIppatsu: false,
          doraIndicators, roundWind: 1, seatWind: 1,
        };
        const yaku = calculateYaku(hand, melds, context);
        const han = Math.max(yaku.reduce((s, y) => s + y.han, 0), 1);
        const fu = calculateFu(true, melds.length === 0);
        const scoreResult = calculateScore(han, fu, false, true);
        const lost = scoreResult.nonDealer || scoreResult.total || 1000;

        set({
          opponentHand: hand,
          wall: newWall,
          playerScore: playerScore - lost,
          opponentScore: opponentScore + lost,
          opponentWins: opponentWins + 1,
          phase: GAME_PHASE.ROUND_END,
          roundResult: {
            type: 'opponent_win', winType: 'tsumo',
            yaku, han, fu, score: lost, rankName: getRankName(han, fu)
          },
          message: `相手のツモ！ ${lost}点の支払い`,
        });
        audioManager.playSE('POINT_STICK');
      },
    }),
    {
      name: 'strip-mahjong-save',
      partialize: (s) => ({ unlockedCGs: s.unlockedCGs, difficulty: s.difficulty }),
    }
  )
);

export default useGameStore;
