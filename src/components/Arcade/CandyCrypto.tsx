import React, { useEffect, useRef, useState } from 'react';
import { X, Trophy, AlertTriangle, Bitcoin, Coins, Gem, Wallet, Zap } from 'lucide-react';
import { soundManager } from '../../utils/soundManager';

interface CandyCryptoProps {
  onGameOver: (score: number, won: boolean) => void;
  onClose: () => void;
}

const BOARD_SIZE = 8;
const CANDY_TYPES = 4; // Reduced from 5 for better mobile gameplay
const TIME_LIMIT = 60; // 1 minute
const ANIMATION_DURATION = 300;

// Crypto Icons & Colors
const CRYPTO_ASSETS = [
  { id: 0, symbol: 'BTC', color: '#F7931A', icon: Bitcoin },
  { id: 1, symbol: 'ETH', color: '#627EEA', icon: Gem },
  { id: 2, symbol: 'LTC', color: '#345D9D', icon: Coins },
  { id: 3, symbol: 'XRP', color: '#61DAFB', icon: Zap },
  { id: 4, symbol: 'BNB', color: '#F3BA2F', icon: Wallet },
];

const CryptoIcon = ({ type, size = 20 }: { type: number, size?: number }) => {
    const asset = CRYPTO_ASSETS[type] || CRYPTO_ASSETS[0];
    const Icon = asset.icon;
    return <Icon size={size} className="text-white drop-shadow-md" />;
};

const CandyCrypto: React.FC<CandyCryptoProps> = ({ onGameOver, onClose }) => {
  const [grid, setGrid] = useState<number[][]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [startCount, setStartCount] = useState(3);
  
  const [selectedCandy, setSelectedCandy] = useState<{r: number, c: number} | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cursorPos, setCursorPos] = useState({r: 0, c: 0});
  
  const gridRef = useRef<number[][]>([]);
  const scoreRef = useRef(0);
  const timeRef = useRef(TIME_LIMIT);
  const gameIntervalRef = useRef<any>(null);
  const gameOverTimeoutRef = useRef<any>(null);
  const gameActiveRef = useRef(true);
  
  // Initialize Board
  useEffect(() => {
    gameActiveRef.current = true;
    initBoard();
    
    // Countdown
    const timer = setInterval(() => {
      setStartCount(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          startGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
        gameActiveRef.current = false;
        clearInterval(timer);
        if (gameIntervalRef.current) clearInterval(gameIntervalRef.current);
        if (gameOverTimeoutRef.current) clearTimeout(gameOverTimeoutRef.current);
        soundManager.stopAll();
    };
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (gameOver || startCount > 0) return;
        
        switch(e.key) {
            case 'ArrowUp': 
                setCursorPos(prev => ({...prev, r: Math.max(0, prev.r - 1)}));
                break;
            case 'ArrowDown': 
                setCursorPos(prev => ({...prev, r: Math.min(BOARD_SIZE - 1, prev.r + 1)}));
                break;
            case 'ArrowLeft': 
                setCursorPos(prev => ({...prev, c: Math.max(0, prev.c - 1)}));
                break;
            case 'ArrowRight': 
                setCursorPos(prev => ({...prev, c: Math.min(BOARD_SIZE - 1, prev.c + 1)}));
                break;
            case ' ': 
            case 'Enter':
                handleCandyClick(cursorPos.r, cursorPos.c);
                break;
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, startCount, cursorPos, selectedCandy, isProcessing]); // Dependencies for latest state

  const initBoard = () => {
      const newGrid = [];
      for (let r = 0; r < BOARD_SIZE; r++) {
          const row: number[] = [];
          for (let c = 0; c < BOARD_SIZE; c++) {
              let type;
              do {
                  type = Math.floor(Math.random() * CANDY_TYPES);
              } while (
                  (c >= 2 && row[c-1] === type && row[c-2] === type) ||
                  (r >= 2 && newGrid[r-1][c] === type && newGrid[r-2][c] === type)
              );
              row.push(type);
          }
          newGrid.push(row);
      }
      gridRef.current = newGrid;
      setGrid([...newGrid.map(r => [...r])]);
  };

  const startGame = () => {
    gameIntervalRef.current = setInterval(() => {
      if (scoreRef.current >= 99999 || timeRef.current <= 0) {
        clearInterval(gameIntervalRef.current);
        handleGameOver(scoreRef.current >= 1000); // Simple win condition
      } else {
        timeRef.current -= 1;
        setTimeLeft(timeRef.current);
      }
    }, 1000);
  };

  const handleCandyClick = async (r: number, c: number) => {
      if (isProcessing || gameOver) return;
      
      if (!selectedCandy) {
          setSelectedCandy({r, c});
      } else {
          const { r: r1, c: c1 } = selectedCandy;
          if (r1 === r && c1 === c) {
              setSelectedCandy(null); // Deselect
              return;
          }

          // Check adjacency
          const isAdjacent = Math.abs(r1 - r) + Math.abs(c1 - c) === 1;
          
          if (isAdjacent) {
              await swapCandies(r1, c1, r, c);
              setSelectedCandy(null);
          } else {
              setSelectedCandy({r, c}); // Select new
          }
      }
  };

  const swapCandies = async (r1: number, c1: number, r2: number, c2: number) => {
      setIsProcessing(true);
      
      // Swap in Ref
      const temp = gridRef.current[r1][c1];
      gridRef.current[r1][c1] = gridRef.current[r2][c2];
      gridRef.current[r2][c2] = temp;
      soundManager.playSwap();
      
      // Update UI
      setGrid([...gridRef.current.map(r => [...r])]);
      
      await new Promise(resolve => setTimeout(resolve, ANIMATION_DURATION));
      
      // Check Matches
      if (!gameActiveRef.current) return;
      
      const matches = findMatches();
      if (matches.length > 0) {
          await processMatches(matches);
      } else {
          // Swap back if no match
          const temp2 = gridRef.current[r1][c1];
          gridRef.current[r1][c1] = gridRef.current[r2][c2];
          gridRef.current[r2][c2] = temp2;
          if (gameActiveRef.current) soundManager.playError(); // Invalid swap
          setGrid([...gridRef.current.map(r => [...r])]);
          setIsProcessing(false);
      }
  };

  const findMatches = () => {
      const matches = new Set<string>();
      
      // Horizontal
      for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE - 2; c++) {
              const type = gridRef.current[r][c];
              if (type === -1) continue;
              if (gridRef.current[r][c+1] === type && gridRef.current[r][c+2] === type) {
                  matches.add(`${r},${c}`);
                  matches.add(`${r},${c+1}`);
                  matches.add(`${r},${c+2}`);
              }
          }
      }
      
      // Vertical
      for (let r = 0; r < BOARD_SIZE - 2; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
              const type = gridRef.current[r][c];
              if (type === -1) continue;
              if (gridRef.current[r+1][c] === type && gridRef.current[r+2][c] === type) {
                  matches.add(`${r},${c}`);
                  matches.add(`${r+1},${c}`);
                  matches.add(`${r+2},${c}`);
              }
          }
      }
      
      return Array.from(matches).map(s => {
          const [r, c] = s.split(',').map(Number);
          return {r, c};
      });
  };

  const processMatches = async (matches: {r: number, c: number}[]) => {
      if (!gameActiveRef.current) return;
      
      // Remove matches
      matches.forEach(m => {
          gridRef.current[m.r][m.c] = -1; // Empty
      });
      setGrid([...gridRef.current.map(r => [...r])]);
      
      scoreRef.current += matches.length * 10;
      setScore(scoreRef.current);
      if (gameActiveRef.current) soundManager.playMatch();
      
      await new Promise(resolve => setTimeout(resolve, ANIMATION_DURATION));
      if (!gameActiveRef.current) return;
      
      // Gravity
      await applyGravity();
  };

  const applyGravity = async () => {
      if (!gameActiveRef.current) return;
      
      let moved = false;
      
      for (let c = 0; c < BOARD_SIZE; c++) {
          let emptyRow = -1;
          for (let r = BOARD_SIZE - 1; r >= 0; r--) {
              if (gridRef.current[r][c] === -1 && emptyRow === -1) {
                  emptyRow = r;
              } else if (gridRef.current[r][c] !== -1 && emptyRow !== -1) {
                  gridRef.current[emptyRow][c] = gridRef.current[r][c];
                  gridRef.current[r][c] = -1;
                  emptyRow--;
                  moved = true;
              }
          }
      }
      
      // Refill top
      for (let r = 0; r < BOARD_SIZE; r++) {
          for (let c = 0; c < BOARD_SIZE; c++) {
              if (gridRef.current[r][c] === -1) {
                  gridRef.current[r][c] = Math.floor(Math.random() * CANDY_TYPES);
                  moved = true;
              }
          }
      }
      
      setGrid([...gridRef.current.map(r => [...r])]);
      
      if (moved) {
          await new Promise(resolve => setTimeout(resolve, ANIMATION_DURATION));
          if (!gameActiveRef.current) return;
          
          const newMatches = findMatches();
          if (newMatches.length > 0) {
              await processMatches(newMatches);
          } else {
              setIsProcessing(false);
          }
      } else {
          setIsProcessing(false);
      }
  };

  const handleGameOver = (win: boolean) => {
    if (!gameActiveRef.current) return; // Prevent double call
    gameActiveRef.current = false;
    setGameOver(true);
    setGameWon(win);
    if (win) soundManager.playWin();
    else soundManager.playGameOver();

    if (gameIntervalRef.current) clearInterval(gameIntervalRef.current);
    if (gameOverTimeoutRef.current) clearTimeout(gameOverTimeoutRef.current);
    
    // Auto-close after delay, but user can also click close button
    gameOverTimeoutRef.current = setTimeout(() => {
        onGameOver(scoreRef.current, win);
    }, 3000); // Increased delay to allow reading score
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="absolute top-4 right-4" onClick={onClose}>
            <X className="text-white" />
        </div>
        
        <div className="flex justify-between w-full max-w-sm mb-4">
            <div className="text-white font-bold text-xl">SCORE: <span className="text-[#39FF14]">{score}</span></div>
            <div className="text-white font-bold text-xl">TIME: <span className={timeLeft < 30 ? "text-red-500" : "text-white"}>{timeLeft}</span></div>
        </div>

        <div className="relative bg-slate-900 border-4 border-[#B026FF] rounded-lg p-2 shadow-[0_0_20px_#39FF14]">
            <div className="grid grid-cols-8 gap-1" style={{ width: 'min(90vw, 350px)', height: 'min(90vw, 350px)' }}>
                {grid.map((row, r) => (
                    row.map((type, c) => (
                        <div 
                            key={`${r}-${c}`}
                            onClick={() => handleCandyClick(r, c)}
                            className={`
                                relative rounded-full cursor-pointer transition-all duration-300 flex items-center justify-center
                                ${selectedCandy?.r === r && selectedCandy?.c === c ? 'scale-110 ring-2 ring-white z-10' : 'hover:scale-105'}
                                ${cursorPos.r === r && cursorPos.c === c ? 'ring-2 ring-[#39FF14]' : ''}
                                ${type === -1 ? 'invisible' : ''}
                            `}
                            style={{
                                backgroundColor: CRYPTO_ASSETS[type]?.color || '#333',
                                boxShadow: `inset 0 -2px 5px rgba(0,0,0,0.3), 0 2px 5px rgba(0,0,0,0.2)`
                            }}
                        >
                            {/* Icon */}
                            {type !== -1 && <CryptoIcon type={type} size={22} />}
                        </div>
                    ))
                ))}
            </div>

            {startCount > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-20">
                    <span className="text-6xl font-black text-[#B026FF] animate-ping">{startCount}</span>
                </div>
            )}
            
            {gameOver && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-30">
                    {gameWon ? <Trophy size={48} className="text-yellow-400 mb-2"/> : <AlertTriangle size={48} className="text-red-500 mb-2"/>}
                    <h2 className="text-3xl font-bold text-white mb-1">{gameWon ? 'LEVEL CLEARED!' : 'GAME OVER'}</h2>
                    <p className="text-[#39FF14] text-xl mb-4">Score: {score}</p>
                    <button 
                        onClick={() => onGameOver(score, gameWon)}
                        className="bg-[#39FF14] text-black font-bold px-6 py-2 rounded-full hover:bg-white transition-colors"
                    >
                        CONTINUE
                    </button>
                </div>
            )}
        </div>
        
        <p className="mt-4 text-xs text-gray-500">Match 3 or more candies to score.</p>
    </div>
  );
};

export default CandyCrypto;
