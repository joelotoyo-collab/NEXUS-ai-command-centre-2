import { useEffect, useState } from 'react';
import { AppProvider, useApp } from '@/lib/app-context';
import { sound } from '@/lib/audio';
import { SplashScreen } from '@/components/SplashScreen';
import { HomeScreen } from '@/components/HomeScreen';
import { SettingsPanel, StatsPanel } from '@/components/Panels';
import MemoryMatch from '@/games/MemoryMatch';
import SequenceRecall from '@/games/SequenceRecall';
import Game2048 from '@/games/Game2048';
import WordScramble from '@/games/WordScramble';
import MathBlitz from '@/games/MathBlitz';
import SlidingPuzzle from '@/games/SlidingPuzzle';
import JigsawPuzzle from '@/games/JigsawPuzzle';
import LightsOut from '@/games/LightsOut';
import MiniSudoku from '@/games/MiniSudoku';
import Chess from '@/games/Chess';
import TowersOfHanoi from '@/games/TowersOfHanoi';
import NQueens from '@/games/NQueens';

type View = { kind: 'home' } | { kind: 'game'; gameId: string };

function Shell() {
  const { settings } = useApp();
  const [splashDone, setSplashDone] = useState(false);
  const [view, setView] = useState<View>({ kind: 'home' });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [gameKey, setGameKey] = useState(0);

  const inGame = view.kind === 'game';
  const menuMusic = !inGame;

  useEffect(() => {
    if (!splashDone) return;
    if (settings.musicEnabled) sound.startMusic(menuMusic ? 'menu' : 'game');
    else sound.stopMusic();
  }, [splashDone, menuMusic, settings.musicEnabled]);

  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  const play = (gameId: string) => {
    setGameKey((k) => k + 1);
    setView({ kind: 'game', gameId });
  };

  if (!splashDone) return <SplashScreen onDone={() => setSplashDone(true)} />;

  let gameEl: React.ReactNode = null;
  if (view.kind === 'game') {
    const exit = () => setView({ kind: 'home' });
    switch (view.gameId) {
      case 'memory-match':
        gameEl = <MemoryMatch key={gameKey} onExit={exit} />;
        break;
      case 'sequence-recall':
        gameEl = <SequenceRecall key={gameKey} onExit={exit} />;
        break;
      case '2048':
        gameEl = <Game2048 key={gameKey} onExit={exit} />;
        break;
      case 'word-scramble':
        gameEl = <WordScramble key={gameKey} onExit={exit} />;
        break;
      case 'math-blitz':
        gameEl = <MathBlitz key={gameKey} onExit={exit} />;
        break;
      case 'sliding-puzzle':
        gameEl = <SlidingPuzzle key={gameKey} onExit={exit} />;
        break;
      case 'jigsaw-puzzle':
        gameEl = <JigsawPuzzle key={gameKey} onExit={exit} />;
        break;
      case 'lights-out':
        gameEl = <LightsOut key={gameKey} onExit={exit} />;
        break;
      case 'mini-sudoku':
        gameEl = <MiniSudoku key={gameKey} onExit={exit} />;
        break;
      case 'chess':
        gameEl = <Chess key={gameKey} onExit={exit} />;
        break;
      case 'towers-of-hanoi':
        gameEl = <TowersOfHanoi key={gameKey} onExit={exit} />;
        break;
      case 'n-queens':
        gameEl = <NQueens key={gameKey} onExit={exit} />;
        break;
    }
  }

  return (
    <div className={settings.reducedMotion ? '[&_*]:!transition-none' : ''}>
      {view.kind === 'home' ? (
        <HomeScreen
          onPlay={play}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenStats={() => setStatsOpen(true)}
        />
      ) : (
        gameEl
      )}
      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <StatsPanel open={statsOpen} onClose={() => setStatsOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
