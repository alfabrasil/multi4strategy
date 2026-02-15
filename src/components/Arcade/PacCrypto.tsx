import React, { useEffect, useRef, useState } from 'react';
import { X, Trophy, AlertTriangle, ArrowUp, ArrowDown, ArrowLeft, ArrowRight } from 'lucide-react';
import { soundManager } from '../../utils/soundManager';

interface PacCryptoProps {
  onGameOver: (score: number, won: boolean) => void;
  onClose: () => void;
}

const CELL_SIZE = 20;
const MAP_WIDTH = 15;
const MAP_HEIGHT = 17;
const TURN_TOL = 0.06;
const PLAYER_SPEED = 0.095;
const GHOST_SPEEDS = [0.07, 0.065, 0.075, 0.08];

// 0=Wall, 1=Dot, 2=Power, 9=Empty
const LEVEL_MAP = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [0,1,1,1,1,1,1,0,1,1,1,1,1,1,0],
  [0,1,0,0,1,0,1,0,1,0,1,0,0,1,0],
  [0,2,0,0,1,0,1,1,1,0,1,0,0,2,0],
  [0,1,1,1,1,1,1,0,1,1,1,1,1,1,0],
  [0,1,0,0,1,0,0,0,0,0,1,0,0,1,0],
  [0,1,1,1,1,1,1,9,1,1,1,1,1,1,0],
  [0,0,0,0,1,0,9,9,9,0,1,0,0,0,0],
  [0,1,1,1,1,0,9,9,9,0,1,1,1,1,0],
  [0,1,0,0,1,0,0,0,0,0,1,0,0,1,0],
  [0,1,1,1,1,1,1,0,1,1,1,1,1,1,0],
  [0,1,0,0,1,0,1,0,1,0,1,0,0,1,0],
  [0,2,1,0,1,1,1,9,1,1,1,0,1,2,0],
  [0,0,1,0,1,0,0,0,0,0,1,0,1,0,0],
  [0,1,1,1,1,1,1,0,1,1,1,1,1,1,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
];

const COLORS = {
  WALL: '#B026FF', // Neon Purple
  DOT: '#39FF14',  // Neon Green
  POWER: '#FFFFFF',
  PAC: '#FFFF00',
  GHOSTS: ['#FF0000', '#00FFFF', '#FFB8FF', '#FFB852'],
  BG: '#000000'
};

const PacCrypto: React.FC<PacCryptoProps> = ({ onGameOver, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [startCount, setStartCount] = useState(3);
  
  // Game State Refs (for loop)
  const playerRef = useRef({ x: 7, y: 12, dir: {x:0, y:0}, nextDir: {x:0, y:0}, speed: PLAYER_SPEED });
  const ghostsRef = useRef([
    { x: 7, y: 7, color: COLORS.GHOSTS[0], dir: {x:1, y:0}, speed: GHOST_SPEEDS[0] },
    { x: 6, y: 8, color: COLORS.GHOSTS[1], dir: {x:-1, y:0}, speed: GHOST_SPEEDS[1] },
    { x: 8, y: 8, color: COLORS.GHOSTS[2], dir: {x:0, y:1}, speed: GHOST_SPEEDS[2] },
    { x: 7, y: 6, color: COLORS.GHOSTS[3], dir: {x:0, y:-1}, speed: GHOST_SPEEDS[3] }
  ]);
  const mapRef = useRef(LEVEL_MAP.map(row => [...row]));
  const reqRef = useRef<number>();
  const scoreRef = useRef(0);
  const timeRef = useRef(120);
  const lastTimeRef = useRef(Date.now());
  const gameIntervalRef = useRef<any>(null);
  const gameOverTimeoutRef = useRef<any>(null);
  const gameActiveRef = useRef(true);


  // Countdown
  useEffect(() => {
    gameActiveRef.current = true;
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
        if (reqRef.current) cancelAnimationFrame(reqRef.current);
        if (gameOverTimeoutRef.current) clearTimeout(gameOverTimeoutRef.current);
        soundManager.stopAll();
    };
  }, []);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (gameOver) return;
        switch(e.key) {
            case 'ArrowUp': handleInput(0, -1); break;
            case 'ArrowDown': handleInput(0, 1); break;
            case 'ArrowLeft': handleInput(-1, 0); break;
            case 'ArrowRight': handleInput(1, 0); break;
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  const startGame = () => {
    lastTimeRef.current = Date.now();
    gameLoop();
    // Timer
    gameIntervalRef.current = setInterval(() => {
      if (scoreRef.current >= 99999 || timeRef.current <= 0) { // End condition handled in loop
        clearInterval(gameIntervalRef.current);
      } else {
        timeRef.current -= 1;
        setTimeLeft(timeRef.current);
        
        // Increase difficulty
        if (timeRef.current % 30 === 0) {
           ghostsRef.current.forEach(g => g.speed *= 1.05);
        }
      }
    }, 1000);
  };

  const handleInput = (dx: number, dy: number) => {
    playerRef.current.nextDir = { x: dx, y: dy };
  };

  // Helper: Check collision with walls
  const canMove = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (iy < 0 || iy >= MAP_HEIGHT || ix < 0 || ix >= MAP_WIDTH) return false;
    return mapRef.current[iy][ix] !== 0;
  };

  const gameLoop = () => {
    if (gameOver || gameWon) return;

    const now = Date.now();
    // const dt = (now - lastTimeRef.current) / 1000; // Not using dt for simplicity in grid movement
    lastTimeRef.current = now;

    const player = playerRef.current;
    const map = mapRef.current;

    // 1. Update Player Direction if aligned with grid
    if (Math.abs(player.x - Math.round(player.x)) < TURN_TOL && Math.abs(player.y - Math.round(player.y)) < TURN_TOL) {
        player.x = Math.round(player.x);
        player.y = Math.round(player.y);
        
        // Try to change direction
        if (player.nextDir.x !== 0 || player.nextDir.y !== 0) {
            if (canMove(player.x + player.nextDir.x, player.y + player.nextDir.y)) {
                player.dir = player.nextDir;
            }
        }
        
        // Stop if wall ahead
        if (!canMove(player.x + player.dir.x, player.y + player.dir.y)) {
            player.dir = { x: 0, y: 0 };
        }
    }

    // 2. Move Player
    player.x += player.dir.x * player.speed;
    player.y += player.dir.y * player.speed;

    // 3. Eat Dots
    const px = Math.round(player.x);
    const py = Math.round(player.y);
    if (map[py] && map[py][px] === 1) {
        map[py][px] = 9; // Empty
        scoreRef.current += 10;
        setScore(scoreRef.current);
        if (gameActiveRef.current) soundManager.playWaka();
    } else if (map[py] && map[py][px] === 2) {
        map[py][px] = 9;
        scoreRef.current += 50;
        setScore(scoreRef.current);
        if (gameActiveRef.current) soundManager.playEatGhost(); // Using eat ghost sound for powerup
        // Power mode logic could go here (make ghosts edible)
    }

    // 4. Move Ghosts
    ghostsRef.current.forEach(ghost => {
        if (Math.abs(ghost.x - Math.round(ghost.x)) < TURN_TOL && Math.abs(ghost.y - Math.round(ghost.y)) < TURN_TOL) {
             ghost.x = Math.round(ghost.x);
             ghost.y = Math.round(ghost.y);
             
             // Simple Random AI
             const dirs = [{x:1,y:0}, {x:-1,y:0}, {x:0,y:1}, {x:0,y:-1}];
             const validDirs = dirs.filter(d => canMove(ghost.x + d.x, ghost.y + d.y));
             if (validDirs.length > 0) {
                 const rnd = validDirs[Math.floor(Math.random() * validDirs.length)];
                 ghost.dir = rnd;
             }
        }
        ghost.x += ghost.dir.x * ghost.speed;
        ghost.y += ghost.dir.y * ghost.speed;

        // Collision Player-Ghost
        if (Math.hypot(player.x - ghost.x, player.y - ghost.y) < 0.75) {
            handleGameOver(false);
            return;
        }
    });

    // 5. Win/Loss Check
    if (timeRef.current <= 0) {
        handleGameOver(true); // Time up = Game Over but keep score
        return;
    }

    // Check if all dots eaten
    let dotsLeft = false;
    for(let r of map) if(r.includes(1) || r.includes(2)) dotsLeft = true;
    if (!dotsLeft) {
        handleGameOver(true);
        return;
    }

    // Draw
    draw();
    reqRef.current = requestAnimationFrame(gameLoop);
  };

  const handleGameOver = (win: boolean) => {
    if (!gameActiveRef.current) return; // Prevent double call
    gameActiveRef.current = false;
    setGameOver(true);
    setGameWon(win);
    if (win) soundManager.playWin();
    else soundManager.playGameOver();
    
    if (reqRef.current) cancelAnimationFrame(reqRef.current);
    if (gameIntervalRef.current) clearInterval(gameIntervalRef.current);
    if (gameOverTimeoutRef.current) clearTimeout(gameOverTimeoutRef.current);
    
    // Auto-close after delay, but user can also click close button
    gameOverTimeoutRef.current = setTimeout(() => {
        onGameOver(scoreRef.current, win);
    }, 3000); // Increased delay
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = COLORS.BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Map
    mapRef.current.forEach((row, y) => {
        row.forEach((cell, x) => {
            if (cell === 0) {
                ctx.fillStyle = COLORS.WALL;
                ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
                // Inner black for neon effect
                ctx.fillStyle = '#000';
                ctx.fillRect(x * CELL_SIZE + 2, y * CELL_SIZE + 2, CELL_SIZE - 4, CELL_SIZE - 4);
            } else if (cell === 1) {
                ctx.fillStyle = COLORS.DOT;
                ctx.beginPath();
                ctx.arc(x * CELL_SIZE + CELL_SIZE/2, y * CELL_SIZE + CELL_SIZE/2, 2, 0, Math.PI * 2);
                ctx.fill();
            } else if (cell === 2) {
                ctx.fillStyle = COLORS.POWER;
                ctx.beginPath();
                ctx.arc(x * CELL_SIZE + CELL_SIZE/2, y * CELL_SIZE + CELL_SIZE/2, 6, 0, Math.PI * 2);
                ctx.fill();
            }
        });
    });

    // Draw Player
    const p = playerRef.current;
    ctx.save();
    
    // Determine angle based on direction
    let angle = 0;
    if (p.dir.x === 1) angle = 0;
    else if (p.dir.x === -1) angle = Math.PI;
    else if (p.dir.y === 1) angle = Math.PI / 2;
    else if (p.dir.y === -1) angle = -Math.PI / 2;

    const cx = p.x * CELL_SIZE + CELL_SIZE/2;
    const cy = p.y * CELL_SIZE + CELL_SIZE/2;

    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.translate(-cx, -cy);

    ctx.fillStyle = COLORS.PAC;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0.2 * Math.PI, 1.8 * Math.PI);
    ctx.lineTo(cx, cy);
    ctx.fill();
    ctx.restore();

    // Draw Ghosts
    ghostsRef.current.forEach(g => {
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(g.x * CELL_SIZE + CELL_SIZE/2, g.y * CELL_SIZE + CELL_SIZE/2, 8, 0, Math.PI * 2);
        ctx.fill();
    });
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

        <div className="relative border-4 border-[#B026FF] rounded-lg shadow-[0_0_20px_#B026FF]">
            <canvas 
                ref={canvasRef} 
                width={MAP_WIDTH * CELL_SIZE} 
                height={MAP_HEIGHT * CELL_SIZE} 
                className="bg-black block"
            />
            {startCount > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                    <span className="text-6xl font-black text-[#39FF14] animate-ping">{startCount}</span>
                </div>
            )}
            {gameOver && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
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

        {/* Controls */}
        <div className="mt-8 grid grid-cols-3 gap-4">
            <div/>
            <button 
                className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#39FF14]/20 active:border-[#39FF14]"
                onTouchStart={() => handleInput(0, -1)}
                onMouseDown={() => handleInput(0, -1)}
            ><ArrowUp className="text-white"/></button>
            <div/>
            <button 
                className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#39FF14]/20 active:border-[#39FF14]"
                onTouchStart={() => handleInput(-1, 0)}
                onMouseDown={() => handleInput(-1, 0)}
            ><ArrowLeft className="text-white"/></button>
            <button 
                className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#39FF14]/20 active:border-[#39FF14]"
                onTouchStart={() => handleInput(0, 1)}
                onMouseDown={() => handleInput(0, 1)}
            ><ArrowDown className="text-white"/></button>
            <button 
                className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#39FF14]/20 active:border-[#39FF14]"
                onTouchStart={() => handleInput(1, 0)}
                onMouseDown={() => handleInput(1, 0)}
            ><ArrowRight className="text-white"/></button>
        </div>
        
        <p className="mt-4 text-xs text-gray-500">Use on-screen buttons to move.</p>
    </div>
  );
};

export default PacCrypto;
