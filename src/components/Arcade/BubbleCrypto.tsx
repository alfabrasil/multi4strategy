import React, { useEffect, useRef, useState } from 'react';
import { X, Trophy, AlertTriangle, ArrowLeft, ArrowRight } from 'lucide-react';
import { soundManager } from '../../utils/soundManager';

interface BubbleCryptoProps {
  onGameOver: (score: number, won: boolean) => void;
  onClose: () => void;
}

const GRID_ROWS = 12;
const GRID_COLS = 8;
const BUBBLE_RADIUS = 18;
const HEX_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3);
const SHOOT_SPEED = 12;
const TIME_LIMIT = 120; // 2 minutes

const COLORS = [
  '#FF0000', // Red
  '#00FF00', // Green
  '#0000FF', // Blue
  '#FFFF00', // Yellow
  '#FF00FF', // Magenta
]; // Removed Cyan for better mobile gameplay

const BubbleCrypto: React.FC<BubbleCryptoProps> = ({ onGameOver, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [startCount, setStartCount] = useState(3);

  // Game State Refs
  const gridRef = useRef<number[][]>([]); // -1 empty, 0-5 colors
  const projectileRef = useRef<{x: number, y: number, dx: number, dy: number, color: number} | null>(null);
  const nextColorRef = useRef<number>(Math.floor(Math.random() * COLORS.length));
  const shooterAngleRef = useRef(Math.PI / 2); // 90 degrees (up)
  const reqRef = useRef<number>();
  const scoreRef = useRef(0);
  const timeRef = useRef(TIME_LIMIT);
  const shotsFiredRef = useRef(0);
  const rowsAddedRef = useRef(0);
  const gameIntervalRef = useRef<any>(null);
  const gameOverTimeoutRef = useRef<any>(null);
  const gameActiveRef = useRef(true);

  // Init Grid
  useEffect(() => {
    gameActiveRef.current = true;
    const rows = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      const row = [];
      for (let c = 0; c < GRID_COLS; c++) {
        // Fill first 5 rows
        if (r < 5) {
          row.push(Math.floor(Math.random() * COLORS.length));
        } else {
          row.push(-1);
        }
      }
      rows.push(row);
    }
    gridRef.current = rows;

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
            case 'ArrowLeft': handleInput(0.1); break;
            case 'ArrowRight': handleInput(-0.1); break;
            case 'ArrowUp': 
            case ' ': // Spacebar
                shootBubble(); 
                break;
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, startCount]);

  const startGame = () => {
    gameLoop();
    // Timer
    gameIntervalRef.current = setInterval(() => {
      if (scoreRef.current >= 99999 || timeRef.current <= 0) {
        clearInterval(gameIntervalRef.current);
      } else {
        timeRef.current -= 1;
        setTimeLeft(timeRef.current);
      }
    }, 1000);
  };

  const getBubblePos = (r: number, c: number) => {
    const x = (c * BUBBLE_RADIUS * 2) + ((r % 2) * BUBBLE_RADIUS) + BUBBLE_RADIUS;
    const y = (r * HEX_HEIGHT) + BUBBLE_RADIUS;
    return { x, y };
  };

  const shootBubble = () => {
    if (projectileRef.current || !gameActiveRef.current) return; // Already shooting
    
    const angle = shooterAngleRef.current;
    projectileRef.current = {
      x: (GRID_COLS * BUBBLE_RADIUS), // Center X (approx)
      y: (GRID_ROWS * HEX_HEIGHT) + 50, // Bottom Y
      dx: Math.cos(angle) * SHOOT_SPEED,
      dy: -Math.sin(angle) * SHOOT_SPEED, // Up is negative Y
      color: nextColorRef.current
    };
    
    // Prepare next color
    nextColorRef.current = Math.floor(Math.random() * COLORS.length);
    shotsFiredRef.current++;
    if (gameActiveRef.current) soundManager.playShoot();

    // Add row every 8 shots
    if (shotsFiredRef.current % 8 === 0) {
        addNewRow();
    }
  };

  const addNewRow = () => {
      const newRow = [];
      for(let i=0; i<GRID_COLS; i++) newRow.push(Math.floor(Math.random() * COLORS.length));
      
      // Shift down
      gridRef.current.pop(); // Remove bottom (check game over first?)
      gridRef.current.unshift(newRow);
      rowsAddedRef.current++;
      
      // Check if bubbles reached bottom
      for(let c=0; c<GRID_COLS; c++) {
          if (gridRef.current[GRID_ROWS-2][c] !== -1) { // Grace zone
              handleGameOver(false);
          }
      }
  };

  const handleInput = (deltaAngle: number) => {
      let newAngle = shooterAngleRef.current + deltaAngle;
      if (newAngle < 0.2) newAngle = 0.2;
      if (newAngle > Math.PI - 0.2) newAngle = Math.PI - 0.2;
      shooterAngleRef.current = newAngle;
  };

  const gameLoop = () => {
    if (gameOver || gameWon) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = canvas.width;
    // const height = canvas.height;

    // Update Projectile
    if (projectileRef.current) {
        const p = projectileRef.current;
        p.x += p.dx;
        p.y += p.dy;

        // Wall Bounce
        if (p.x < BUBBLE_RADIUS || p.x > width - BUBBLE_RADIUS) {
            p.dx *= -1;
            p.x = Math.max(BUBBLE_RADIUS, Math.min(p.x, width - BUBBLE_RADIUS));
        }

        // Ceiling Collision
        if (p.y < BUBBLE_RADIUS) {
            snapBubble(p);
        } else {
            // Grid Collision
            // Simple check: iterate all bubbles (can optimize with grid lookup)
            let collided = false;
            for(let r=0; r<GRID_ROWS; r++) {
                for(let c=0; c<GRID_COLS; c++) {
                    if (gridRef.current[r][c] !== -1) {
                        const pos = getBubblePos(r, c);
                        const dist = Math.hypot(p.x - pos.x, p.y - pos.y);
                        if (dist < BUBBLE_RADIUS * 1.8) { // Collision threshold
                            snapBubble(p);
                            collided = true;
                            break;
                        }
                    }
                }
                if (collided) break;
            }
        }
    }

    // Check Time
    if (timeRef.current <= 0) {
        handleGameOver(true);
        return;
    }

    draw();
    reqRef.current = requestAnimationFrame(gameLoop);
  };

  const snapBubble = (p: {x: number, y: number, color: number}) => {
      // Find closest grid slot
      let bestR = -1, bestC = -1;
      let minDist = Infinity;

      for(let r=0; r<GRID_ROWS; r++) {
          for(let c=0; c<GRID_COLS; c++) {
              if (gridRef.current[r][c] === -1) {
                  const pos = getBubblePos(r, c);
                  const dist = Math.hypot(p.x - pos.x, p.y - pos.y);
                  if (dist < minDist) {
                      minDist = dist;
                      bestR = r;
                      bestC = c;
                  }
              }
          }
      }

      if (bestR !== -1) {
          gridRef.current[bestR][bestC] = p.color;
          projectileRef.current = null;
          
          // Check Matches
          const matches = findMatches(bestR, bestC, p.color);
          if (matches.length >= 3) {
              matches.forEach(m => {
                  gridRef.current[m.r][m.c] = -1;
                  scoreRef.current += 10;
              });
              setScore(scoreRef.current);
              soundManager.playPop();
              
              // Drop Floating
              removeFloating();
          }

          // Check Game Over (Bubble too low)
          if (bestR >= GRID_ROWS - 1) {
              handleGameOver(false);
          }
      }
  };

  const findMatches = (r: number, c: number, color: number) => {
      const matches: {r:number, c:number}[] = [];
      const visited = new Set<string>();
      const queue = [{r, c}];
      visited.add(`${r},${c}`);

      while(queue.length > 0) {
          const curr = queue.shift()!;
          matches.push(curr);

          getNeighbors(curr.r, curr.c).forEach(n => {
              if (!visited.has(`${n.r},${n.c}`) && gridRef.current[n.r][n.c] === color) {
                  visited.add(`${n.r},${n.c}`);
                  queue.push(n);
              }
          });
      }
      return matches;
  };

  const removeFloating = () => {
      const visited = new Set<string>();
      const queue: {r:number, c:number}[] = [];

      // Start from top row
      for(let c=0; c<GRID_COLS; c++) {
          if (gridRef.current[0][c] !== -1) {
              queue.push({r:0, c});
              visited.add(`0,${c}`);
          }
      }

      while(queue.length > 0) {
          const curr = queue.shift()!;
          getNeighbors(curr.r, curr.c).forEach(n => {
              if (!visited.has(`${n.r},${n.c}`) && gridRef.current[n.r][n.c] !== -1) {
                  visited.add(`${n.r},${n.c}`);
                  queue.push(n);
              }
          });
      }

      // Remove unvisited
      let dropped = 0;
      for(let r=0; r<GRID_ROWS; r++) {
          for(let c=0; c<GRID_COLS; c++) {
              if (gridRef.current[r][c] !== -1 && !visited.has(`${r},${c}`)) {
                  gridRef.current[r][c] = -1;
                  dropped++;
              }
          }
      }
      if (dropped > 0) {
          scoreRef.current += dropped * 20; // Bonus for dropping
          setScore(scoreRef.current);
      }
  };

  const getNeighbors = (r: number, c: number) => {
      // Hex offsets depend on row parity
      const odd = r % 2 !== 0;
      const offsets = odd ? 
        [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] :
        [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
      
      const neighbors = [];
      for(let o of offsets) {
          const nr = r + o[0];
          const nc = c + o[1];
          if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) {
              neighbors.push({r: nr, c: nc});
          }
      }
      return neighbors;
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

    ctx.fillStyle = '#0f0f1a'; // Dark bg
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid
    for(let r=0; r<GRID_ROWS; r++) {
        for(let c=0; c<GRID_COLS; c++) {
            if (gridRef.current[r][c] !== -1) {
                const pos = getBubblePos(r, c);
                drawBubble(ctx, pos.x, pos.y, COLORS[gridRef.current[r][c]]);
            }
        }
    }

    // Draw Shooter Line
    const startX = (GRID_COLS * BUBBLE_RADIUS);
    const startY = (GRID_ROWS * HEX_HEIGHT) + 50;
    const endX = startX + Math.cos(shooterAngleRef.current) * 60;
    const endY = startY - Math.sin(shooterAngleRef.current) * 60;
    
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Next Bubble
    drawBubble(ctx, startX, startY, COLORS[nextColorRef.current]);

    // Draw Projectile
    if (projectileRef.current) {
        drawBubble(ctx, projectileRef.current.x, projectileRef.current.y, COLORS[projectileRef.current.color]);
    }
  };

  const drawBubble = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, BUBBLE_RADIUS - 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Shine
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(x - 5, y - 5, 5, 0, Math.PI * 2);
      ctx.fill();
      
      // Border
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, BUBBLE_RADIUS - 2, 0, Math.PI * 2);
      ctx.stroke();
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

        <div className="relative border-4 border-[#39FF14] rounded-lg shadow-[0_0_20px_#39FF14] overflow-hidden">
            <canvas 
                ref={canvasRef} 
                width={GRID_COLS * BUBBLE_RADIUS * 2 + BUBBLE_RADIUS} 
                height={(GRID_ROWS * HEX_HEIGHT) + 100} 
                className="bg-[#0f0f1a] block cursor-crosshair"
                onClick={shootBubble}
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
        <div className="mt-6 flex justify-center space-x-8">
            <button 
                className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#39FF14]/20 active:border-[#39FF14]"
                onTouchStart={() => handleInput(0.1)}
                onMouseDown={() => handleInput(0.1)}
            ><ArrowLeft className="text-white"/></button>
            
            <button 
                className="w-20 h-20 bg-[#39FF14] rounded-full flex items-center justify-center border-4 border-black shadow-[0_0_15px_#39FF14] active:scale-95 transition-transform"
                onClick={shootBubble}
            ><span className="font-black text-black">SHOOT</span></button>

            <button 
                className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#39FF14]/20 active:border-[#39FF14]"
                onTouchStart={() => handleInput(-0.1)}
                onMouseDown={() => handleInput(-0.1)}
            ><ArrowRight className="text-white"/></button>
        </div>
        
        <p className="mt-4 text-xs text-gray-500">Aim with arrows, Shoot to match 3 colors.</p>
    </div>
  );
};

export default BubbleCrypto;
