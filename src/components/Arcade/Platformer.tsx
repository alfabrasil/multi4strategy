import React, { useEffect, useRef, useState } from 'react';
import { X, Trophy, AlertTriangle, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { soundManager } from '../../utils/soundManager';

interface PlatformerProps {
  onGameOver: (score: number, won: boolean) => void;
  onClose: () => void;
}

const GRAVITY = 0.5;
const JUMP_FORCE = -13;
const SPEED = 6;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 520; // Increased by 30% (was 400)

// Neon Cyberpunk Palette
const COLORS = {
  BG: '#050510', // Darker, deeper space
  PLAYER: '#00E5FF', // Cyan Neon
  PLAYER_ACCENT: '#FFFFFF',
  PLATFORM: '#7B2CBF', // Deep Purple
  PLATFORM_TOP: '#E0AAFF', // Light Purple top
  COIN: '#FFD60A',
  SPIKE: '#FF0033',
  GOAL: '#39FF14'
};

const LEVEL_DATA = [
    // [x, y, width, height, type] (type: 0=platform, 1=spike, 2=coin, 3=goal)
    [0, 350, 800, 50, 0], // Floor
    [200, 250, 100, 20, 0],
    [400, 200, 100, 20, 0],
    [600, 150, 100, 20, 0],
    [300, 320, 30, 30, 1], // Spike
    [500, 320, 30, 30, 1], // Spike
    [230, 210, 20, 20, 2], // Coin
    [430, 160, 20, 20, 2], // Coin
    [630, 110, 20, 20, 2], // Coin
    [750, 290, 40, 60, 3], // Goal
    // Add procedural generation or longer level logic here
];

const Platformer: React.FC<PlatformerProps> = ({ onGameOver, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [gameOver, setGameOver] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [startCount, setStartCount] = useState(3);

  // Game State
  const playerRef = useRef({ 
      x: 50, y: 300, width: 30, height: 45, // Taller character
      vx: 0, vy: 0, grounded: false,
      facingRight: true,
      animFrame: 0
  });
  const keysRef = useRef({ left: false, right: false, jump: false });
  const cameraRef = useRef({ x: 0 });
  const reqRef = useRef<number>();
  const scoreRef = useRef(0);
  const timeRef = useRef(120);
  const entitiesRef = useRef<any[]>([]); // Mutable copy for coins
  const particlesRef = useRef<any[]>([]); // Particle System
  const gameIntervalRef = useRef<any>(null); // To clear game timer
  const gameOverTimeoutRef = useRef<any>(null);
  const gameActiveRef = useRef(true);

  // Init
  useEffect(() => {
    gameActiveRef.current = true;
    // Deep copy level data to prevent mutation of global constant across restarts
    entitiesRef.current = JSON.parse(JSON.stringify(LEVEL_DATA));

    // Generate endless runner style platforms
    let lastX = 800;
    for(let i=0; i<100; i++) { // More level
        const gap = 100 + Math.random() * 120;
        const width = 120 + Math.random() * 100;
        const height = 150 + Math.random() * 200; // Y pos from top (varied)
        lastX += gap;
        entitiesRef.current.push([lastX, height, width, 20, 0]); // Platform
        
        // Random coin
        if(Math.random() > 0.4) {
            entitiesRef.current.push([lastX + width/2, height - 40, 20, 20, 2]);
        }
        
        // Random spike
        if(Math.random() > 0.8) {
            entitiesRef.current.push([lastX + width/3, height - 30, 30, 30, 1]);
        }
    }
    // Final goal far away
    entitiesRef.current.push([lastX + 200, 350, 40, 60, 3]);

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
        if (gameOver || startCount > 0) return;
        switch(e.key) {
            case 'ArrowLeft': handleInput('left', true); break;
            case 'ArrowRight': handleInput('right', true); break;
            case 'ArrowUp': 
            case ' ': // Spacebar
                handleInput('jump', true); 
                break;
        }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
        if (gameOver) return;
        switch(e.key) {
            case 'ArrowLeft': handleInput('left', false); break;
            case 'ArrowRight': handleInput('right', false); break;
            case 'ArrowUp': 
            case ' ':
                handleInput('jump', false); 
                break;
        }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
        window.removeEventListener('keydown', handleKeyDown);
        window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameOver, startCount]);

  const startGame = () => {
    gameLoop();
    gameIntervalRef.current = setInterval(() => {
      if (scoreRef.current >= 99999 || timeRef.current <= 0) {
        clearInterval(gameIntervalRef.current);
        handleGameOver(false);
      } else {
        timeRef.current -= 1;
        setTimeLeft(timeRef.current);
      }
    }, 1000);
  };

  const handleInput = (type: string, active: boolean) => {
      if (type === 'left') keysRef.current.left = active;
      if (type === 'right') keysRef.current.right = active;
      if (type === 'jump') {
          if (active && playerRef.current.grounded) {
              playerRef.current.vy = JUMP_FORCE;
              playerRef.current.grounded = false;
              if (gameActiveRef.current) soundManager.playJump();
          }
          keysRef.current.jump = active;
      }
  };

  const gameLoop = () => {
    if (gameOver || gameWon) return;

    const player = playerRef.current;
    
    // Horizontal Movement
    if (keysRef.current.left) {
        player.vx = -SPEED;
        player.facingRight = false;
        player.animFrame += 0.2;
    } else if (keysRef.current.right) {
        player.vx = SPEED;
        player.facingRight = true;
        player.animFrame += 0.2;
    } else {
        player.vx *= 0.8; // Friction
        player.animFrame = 0;
    }

    player.x += player.vx;

    // Particles Trail
    if (Math.abs(player.vx) > 3 && Math.random() > 0.5) {
        particlesRef.current.push({
            x: player.x + player.width/2 + (Math.random() * 10 - 5),
            y: player.y + player.height,
            vx: -player.vx * 0.2,
            vy: -Math.random(),
            life: 20,
            color: '#39FF14'
        });
    }

    // Horizontal Collisions
    checkCollisions(true);

    // Vertical Movement
    player.vy += GRAVITY;
    player.y += player.vy;
    player.grounded = false;

    // Vertical Collisions
    checkCollisions(false);

    // Camera Follow
    if (player.x > cameraRef.current.x + 300) {
        cameraRef.current.x = player.x - 300;
    }

    // Death check (fall)
    if (player.y > CANVAS_HEIGHT + 100) {
        if (gameActiveRef.current) soundManager.playDie();
        handleGameOver(false);
        return;
    }

    draw();
    reqRef.current = requestAnimationFrame(gameLoop);
  };

  const checkCollisions = (horizontal: boolean) => {
      const player = playerRef.current;
      
      for (let i = 0; i < entitiesRef.current.length; i++) {
          const e = entitiesRef.current[i];
          const [ex, ey, ew, eh, type] = e;
          
          if (
              player.x < ex + ew &&
              player.x + player.width > ex &&
              player.y < ey + eh &&
              player.y + player.height > ey
          ) {
              // Coin
              if (type === 2) {
                  scoreRef.current += 100;
                  setScore(scoreRef.current);
                  entitiesRef.current.splice(i, 1);
                  i--;
                  if (gameActiveRef.current) soundManager.playCoin();
                  continue;
              }
              // Spike
              if (type === 1) {
                  if (gameActiveRef.current) soundManager.playDie();
                  handleGameOver(false);
                  return;
              }
              // Goal
              if (type === 3) {
                  handleGameOver(true);
                  return;
              }

              // Platform (Solid)
              if (type === 0) {
                  if (horizontal) {
                      if (player.vx > 0) player.x = ex - player.width;
                      else if (player.vx < 0) player.x = ex + ew;
                      player.vx = 0;
                  } else {
                      if (player.vy > 0) { // Falling
                          player.y = ey - player.height;
                          player.grounded = true;
                          player.vy = 0;
                      } else if (player.vy < 0) { // Hitting head
                          player.y = ey + eh;
                          player.vy = 0;
                      }
                  }
              }
          }
      }
  };

  const handleGameOver = (win: boolean) => {
    if (!gameActiveRef.current) return; // Prevent double call
    gameActiveRef.current = false;
    setGameOver(true);
    setGameWon(win);
    if (win) soundManager.playWin();
    else soundManager.playGameOver();
    
    if (reqRef.current) cancelAnimationFrame(reqRef.current);
    if (gameOverTimeoutRef.current) clearTimeout(gameOverTimeoutRef.current);
    
    // Auto-close after delay, but user can also click close button
    gameOverTimeoutRef.current = setTimeout(() => {
        onGameOver(scoreRef.current + (win ? 1000 : 0), win);
    }, 3000); // Increased delay
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear & BG (Cyberpunk Gradient)
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#050510');
    gradient.addColorStop(1, '#1a0b2e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // Parallax Stars / Digital Rain effect
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for(let i=0; i<80; i++) {
        const x = (i * 50 - cameraRef.current.x * (i % 2 === 0 ? 0.2 : 0.5)) % CANVAS_WIDTH;
        const y = (i * 37) % CANVAS_HEIGHT;
        const size = (i % 3) + 1;
        ctx.fillRect(x < 0 ? x + CANVAS_WIDTH : x, y, size, size);
    }

    ctx.save();
    ctx.translate(-cameraRef.current.x, 0);

    // Draw Entities
    entitiesRef.current.forEach(e => {
        const [x, y, w, h, type] = e;
        if (type === 0) {
            // Platform
            ctx.fillStyle = COLORS.PLATFORM;
            ctx.shadowBlur = 15;
            ctx.shadowColor = COLORS.PLATFORM;
            ctx.fillRect(x, y, w, h);
            
            // Neon Top Border
            ctx.fillStyle = COLORS.PLATFORM_TOP;
            ctx.fillRect(x, y, w, 4);
        } else if (type === 1) {
            // Spike
            ctx.fillStyle = COLORS.SPIKE;
            ctx.shadowBlur = 10;
            ctx.shadowColor = COLORS.SPIKE;
            ctx.beginPath();
            ctx.moveTo(x + w/2, y);
            ctx.lineTo(x + w, y + h);
            ctx.lineTo(x, y + h);
            ctx.fill();
        } else if (type === 2) {
            // Coin
            ctx.fillStyle = COLORS.COIN;
            ctx.shadowBlur = 15;
            ctx.shadowColor = COLORS.COIN;
            ctx.beginPath();
            ctx.arc(x + w/2, y + h/2 + Math.sin(Date.now()/200)*3, 8, 0, Math.PI*2);
            ctx.fill();
        } else if (type === 3) {
            // Goal Portal
            ctx.fillStyle = COLORS.GOAL;
            ctx.shadowBlur = 20;
            ctx.shadowColor = COLORS.GOAL;
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = '#fff';
            ctx.fillRect(x + Math.random()*w, y, 2, h);
        }
    });
    ctx.shadowBlur = 0;

    // Draw Particles
    particlesRef.current.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.life / 20;
        ctx.fillRect(p.x, p.y, 4, 4);
        if (p.life <= 0) particlesRef.current.splice(i, 1);
    });
    ctx.globalAlpha = 1.0;

    // Draw Player (Advanced Character)
    const p = playerRef.current;
    drawPlayer(ctx, p.x, p.y, p.width, p.height, p.facingRight, p.animFrame, p.vx);

    ctx.restore();
  };

  const drawPlayer = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, facingRight: boolean, frame: number, vx: number) => {
      ctx.save();
      ctx.translate(x + w/2, y + h/2);
      if (!facingRight) ctx.scale(-1, 1);

      // Glow
      ctx.shadowBlur = 20;
      ctx.shadowColor = COLORS.PLAYER;

      // Body (Cyberpunk Ninja)
      ctx.fillStyle = COLORS.PLAYER;
      // Torso
      ctx.fillRect(-8, -10, 16, 20);
      
      // Head
      ctx.fillStyle = '#111';
      ctx.fillRect(-6, -22, 12, 10);
      // Visor (Eye)
      ctx.fillStyle = COLORS.PLAYER_ACCENT; // Glowing Visor
      ctx.fillRect(2, -20, 6, 4);
      
      // Scarf / Trail
      ctx.fillStyle = '#FF0055';
      ctx.beginPath();
      ctx.moveTo(-6, -18);
      ctx.lineTo(-20 - Math.abs(vx)*2, -15 + Math.sin(frame)*5);
      ctx.lineTo(-6, -12);
      ctx.fill();

      // Limbs (Animation based on frame)
      ctx.fillStyle = '#333';
      const legOffset = Math.sin(frame) * 8;
      // Back Leg
      ctx.fillRect(-8 + legOffset, 10, 6, 12);
      // Front Leg
      ctx.fillRect(-2 - legOffset, 10, 6, 12);
      
      // Arms
      ctx.fillStyle = '#444';
      ctx.fillRect(-2, -8, 12, 4); // Arm holding sword maybe?

      ctx.restore();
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

        <div className="relative border-4 border-[#B026FF] rounded-lg shadow-[0_0_20px_#B026FF] overflow-hidden">
            <canvas 
                ref={canvasRef} 
                width={CANVAS_WIDTH} 
                height={CANVAS_HEIGHT} 
                className="bg-[#0f0f1a] block w-full max-w-[800px] h-auto"
            />
            {startCount > 0 && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-20">
                    <span className="text-6xl font-black text-[#B026FF] animate-ping">{startCount}</span>
                </div>
            )}
            
            {gameOver && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm z-30">
                    {gameWon ? <Trophy size={48} className="text-yellow-400 mb-2"/> : <AlertTriangle size={48} className="text-red-500 mb-2"/>}
                    <h2 className="text-3xl font-bold text-white mb-1">{gameWon ? 'MOON REACHED!' : 'GAME OVER'}</h2>
                    <p className="text-[#39FF14] text-xl mb-4">Score: {score}</p>
                    <button 
                        onClick={() => onGameOver(score + (gameWon ? 1000 : 0), gameWon)}
                        className="bg-[#39FF14] text-black font-bold px-6 py-2 rounded-full hover:bg-white transition-colors"
                    >
                        CONTINUE
                    </button>
                </div>
            )}
        </div>

        <p className="mt-4 text-xs text-gray-500 text-center">Reach the portal at the end!</p>
        {/* Mobile Controls */}
        <div className="mt-6 flex justify-between w-full max-w-md px-8">
            <div className="flex space-x-4">
                <button 
                    className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#B026FF]/40 active:border-[#B026FF]"
                    onTouchStart={() => handleInput('left', true)}
                    onTouchEnd={() => handleInput('left', false)}
                    onMouseDown={() => handleInput('left', true)}
                    onMouseUp={() => handleInput('left', false)}
                ><ArrowLeft className="text-white"/></button>
                <button 
                    className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center border border-white/10 active:bg-[#B026FF]/40 active:border-[#B026FF]"
                    onTouchStart={() => handleInput('right', true)}
                    onTouchEnd={() => handleInput('right', false)}
                    onMouseDown={() => handleInput('right', true)}
                    onMouseUp={() => handleInput('right', false)}
                ><ArrowRight className="text-white"/></button>
            </div>
            
            <button 
                className="w-20 h-20 bg-[#39FF14] rounded-full flex items-center justify-center border-4 border-black shadow-[0_0_15px_#39FF14] active:scale-95 transition-transform"
                onTouchStart={() => handleInput('jump', true)}
                onTouchEnd={() => handleInput('jump', false)}
                onMouseDown={() => handleInput('jump', true)}
                onMouseUp={() => handleInput('jump', false)}
            ><ArrowUp className="text-black" size={32}/></button>
        </div>
    </div>
  );
};

export default Platformer;
