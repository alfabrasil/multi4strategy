import React from 'react';
import { Gamepad2, CheckCircle, Plus, Coins } from 'lucide-react';
import { ARCADE_GAMES } from '../../data/constants';
import PacCrypto from './PacCrypto';
import BubbleCrypto from './BubbleCrypto';
import CandyCrypto from './CandyCrypto';
import Platformer from './Platformer';
import { soundManager } from '../../utils/soundManager';

interface ArcadeScreenProps {
  user: any;
  setUser: React.Dispatch<React.SetStateAction<any>>;
  activeGame: any;
  setActiveGame: React.Dispatch<React.SetStateAction<any>>;
  t: any;
}

const ArcadeScreen: React.FC<ArcadeScreenProps> = ({ user, setUser, activeGame, setActiveGame, t }) => {
  const [gameResult, setGameResult] = React.useState<{title: string, msg: string, prize: number} | null>(null);
  const gameActiveRef = React.useRef(false);

  // Init Audio on first interaction
  React.useEffect(() => {
    const unlockAudio = () => {
        soundManager.init();
        window.removeEventListener('click', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
    };
    window.addEventListener('click', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);
    return () => {
        window.removeEventListener('click', unlockAudio);
        window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  // Daily Credits Reset Logic
  React.useEffect(() => {
    const checkDailyReset = () => {
        const today = new Date().toDateString();
        const lastReset = localStorage.getItem('m4s_arcade_last_reset');
        
        if (lastReset !== today) {
            // New day detected
            setUser((prev: any) => ({
                ...prev,
                arcadeCredits: Math.max(prev.arcadeCredits, 4) // Ensure at least 4 credits, keep more if bought
            }));
            localStorage.setItem('m4s_arcade_last_reset', today);
            // Optional: Notify user
            // alert("Daily Login Bonus: Arcade Credits refilled to 4!");
        }
    };
    checkDailyReset();
    
    // Check every minute just in case user leaves tab open overnight
    const interval = setInterval(checkDailyReset, 60000);
    return () => clearInterval(interval);
  }, [setUser]);

  const handleBuyCredits = () => {
    if (user.m4sBalance < 100) {
      alert("Insufficient M4S Balance! Need 100 M4S.");
      return;
    }
    // eslint-disable-next-line no-restricted-globals
    if (confirm("Buy 1 Arcade Credit for 100 M4S?")) {
      setUser((prev: any) => ({
        ...prev,
        m4sBalance: prev.m4sBalance - 100,
        arcadeCredits: prev.arcadeCredits + 1
      }));
    }
  };

  const handlePlay = (game: any) => {
     if (user.arcadeCredits <= 0) { alert("No credits left! Buy more."); return; }
     
     // Deduct Credit Immediately
     setUser((prev: any) => ({ ...prev, arcadeCredits: prev.arcadeCredits - 1 }));
     setActiveGame(game);
     gameActiveRef.current = true;
     
     // For games other than Pac-Crypto (ID 1), Bubble Fall (ID 2), Candy Crypto (ID 3), Platformer (ID 4) use simulation
     if (game.id !== 1 && game.id !== 2 && game.id !== 3 && game.id !== 4) {
       setTimeout(() => {
          if (!gameActiveRef.current) return;
          gameActiveRef.current = false;

          const win = Math.random() > 0.5;
          const prize = win ? game.reward : 10;
          setUser((prev: any) => ({ ...prev, m4sBalance: prev.m4sBalance + prize }));
          setGameResult({
            title: win ? "YOU WON!" : "GAME OVER",
            msg: win ? `Great job! You earned ${prize} M4S.` : `Better luck next time. Consolation: ${prize} M4S.`,
            prize: prize
          });
          setActiveGame(null);
       }, 3000);
     }
  };

  const handleGameOver = React.useCallback((score: number, won: boolean) => {
    // Double check active state
    if (!gameActiveRef.current) return; 
    
    gameActiveRef.current = false;

    let prize = 0;
    let tier = '';
    const title = won ? "CONGRATULATIONS! LEVEL CLEARED" : "GAME OVER";

    // Reward Logic based on User Request
    // Common: 10-100 | Inter: 101-500 | Hard: 501-999 | Ultra: 1000
    if (score >= 3000) {
        prize = 1000; // Ultra Hard (Requires near perfect game)
        tier = 'ULTRA HARD JACKPOT';
    } else if (score >= 1500) {
        prize = Math.floor(Math.random() * (999 - 501 + 1)) + 501; // Hard
        tier = 'HARD REWARD';
    } else if (score >= 500) {
        prize = Math.floor(Math.random() * (500 - 101 + 1)) + 101; // Intermediate
        tier = 'INTERMEDIATE REWARD';
    } else {
        prize = Math.floor(Math.random() * (100 - 10 + 1)) + 10; // Common
        tier = 'COMMON REWARD';
    }

    // 1 in 10 chance for MAX prize override if score is decent (>500)
    if (score > 500 && Math.random() < 0.1) {
        prize = 1000;
        tier = 'LUCKY JACKPOT (1/10)';
    }

    setUser((prev: any) => ({ ...prev, m4sBalance: prev.m4sBalance + prize }));
    setGameResult({
      title: title,
      msg: `Score: ${score}\nReward: ${prize} M4S (${tier})`,
      prize: prize
    });
    setActiveGame(null);
  }, [setUser, setActiveGame]);

  return (
    <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in relative">
       
       {/* Game Result Modal */}
       {gameResult && (
         <div className="fixed inset-0 z-[70] bg-black/90 flex flex-col items-center justify-center p-6 animate-fade-in">
            <div className="bg-slate-900 border-2 border-[#39FF14] rounded-2xl p-6 w-full max-w-sm text-center shadow-[0_0_30px_rgba(57,255,20,0.3)]">
               <div className="w-20 h-20 bg-black rounded-full mx-auto flex items-center justify-center mb-4 border border-white/10">
                 <Coins size={40} className="text-[#39FF14] animate-bounce" />
               </div>
               <h2 className="text-2xl font-black text-white mb-2 uppercase tracking-wide">{gameResult.title}</h2>
               <p className="text-gray-300 text-sm mb-6 whitespace-pre-line leading-relaxed">{gameResult.msg}</p>
               <button 
                 onClick={() => setGameResult(null)} 
                 className="w-full py-3 bg-[#39FF14] text-black font-bold rounded-xl hover:bg-[#32cc12] transition-colors shadow-lg"
               >
                 COLLECT REWARD
               </button>
            </div>
         </div>
       )}

       {/* Game Overlays */}
       {activeGame && activeGame.id === 1 && (
          <PacCrypto 
             onGameOver={handleGameOver} 
             onClose={() => {
                gameActiveRef.current = false;
                setActiveGame(null);
             }} 
          />
       )}
       {activeGame && activeGame.id === 2 && (
          <BubbleCrypto 
             onGameOver={handleGameOver} 
             onClose={() => {
                gameActiveRef.current = false;
                setActiveGame(null);
             }} 
          />
       )}
       {activeGame && activeGame.id === 3 && (
          <CandyCrypto 
             onGameOver={handleGameOver} 
             onClose={() => {
                gameActiveRef.current = false;
                setActiveGame(null);
             }} 
          />
       )}
       {activeGame && activeGame.id === 4 && (
          <Platformer 
             onGameOver={handleGameOver} 
             onClose={() => {
                gameActiveRef.current = false;
                setActiveGame(null);
             }} 
          />
       )}

       {activeGame && activeGame.id !== 1 && activeGame.id !== 2 && activeGame.id !== 3 && activeGame.id !== 4 && (
          <div className="fixed inset-0 z-[60] bg-black/90 flex flex-col items-center justify-center p-8">
             <Gamepad2 size={64} className="text-[#39FF14] animate-bounce mb-4"/>
             <h2 className="text-2xl font-bold text-white mb-2">Playing {activeGame.name}...</h2>
             <div className="w-full h-2 bg-gray-800 rounded mt-8 overflow-hidden"><div className="h-full bg-[#39FF14] animate-linear-progress" /></div>
          </div>
       )}

       <div className="text-center">
          <h2 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600 uppercase italic">{t.arcade_title}</h2>
          <p className="text-xs text-gray-400">{t.arcade_sub}</p>
       </div>

       {/* Credits & Balance */}
       <div className="bg-slate-900 rounded-xl p-4 border border-white/5 flex flex-col items-center space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2 opacity-10"><Coins size={64} className="text-[#39FF14]" /></div>
          
          <div className="flex items-center space-x-2 z-10">
             <div className="bg-black/50 px-3 py-1 rounded-full border border-[#39FF14]/30 text-[#39FF14] font-mono text-sm flex items-center group relative cursor-help">
                Credits: <span className="text-white ml-1 font-bold">{user.arcadeCredits}</span>
                {/* Debug Tooltip */}
                <div className="absolute top-full mt-2 left-0 w-48 bg-black/90 border border-white/10 p-2 rounded text-[10px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                    Refills to 4 daily.
                </div>
             </div>
             <button onClick={handleBuyCredits} className="text-[10px] bg-[#B026FF] text-white px-3 py-1.5 rounded-full font-bold hover:bg-purple-600 flex items-center shadow-[0_0_10px_#B026FF]">
                <Plus size={10} className="mr-1"/> BUY (100 M4S)
             </button>
             {/* Dev Debug Button */}
             <button 
                onClick={() => {
                    localStorage.removeItem('m4s_arcade_last_reset');
                    alert("Debug: Day reset! Refresh or wait for auto-check to get 4 credits.");
                    window.location.reload();
                }}
                className="w-6 h-6 rounded-full bg-gray-800 text-gray-500 flex items-center justify-center border border-white/5 hover:text-white hover:border-white/20 ml-2"
                title="Debug: Simulate New Day"
             >
                <span className="text-[10px]">⏩</span>
             </button>
          </div>
          
          <div className="w-full bg-gray-800 h-2 rounded-full overflow-hidden border border-white/10 z-10">
              <div className="h-full bg-[#39FF14] shadow-[0_0_10px_#39FF14]" style={{width: `${Math.min(100, (user.arcadeCredits/4)*100)}%`}} />
          </div>
          
          <p className="text-xl font-bold text-white z-10 flex items-center">
              {user.m4sBalance.toLocaleString()} <span className="text-[#39FF14] text-xs ml-1">M4S</span>
          </p>
       </div>

       <div className="bg-black/30 border border-white/5 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center space-x-2"><CheckCircle size={16} className="text-gray-600"/><span className="text-xs text-gray-300">{t.daily_req}</span></div>
          <span className="text-xs text-yellow-500 font-bold">Pending</span>
       </div>

       <div className="grid grid-cols-2 gap-4">
          {ARCADE_GAMES.map(game => (
             <div key={game.id} onClick={() => handlePlay(game)} className="group bg-slate-800 rounded-xl p-3 border border-white/5 hover:border-[#39FF14]/50 cursor-pointer transition-all relative overflow-hidden shadow-lg">
                <div className={`absolute top-0 right-0 w-16 h-16 ${game.color} blur-3xl opacity-20 group-hover:opacity-40 transition-opacity`} />
                <div className="w-10 h-10 rounded-lg bg-black/50 mb-2 flex items-center justify-center border border-white/10 group-hover:border-[#39FF14] transition-colors"><Gamepad2 size={20} className="text-white"/></div>
                <h4 className="text-sm font-bold text-white mb-1 truncate">{game.name}</h4>
                <p className="text-[10px] text-gray-400 h-8 overflow-hidden">{game.description || `${game.time}s • Win up to ${game.reward}`}</p>
                
                <div className="mt-3 flex justify-between items-center">
                    <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded text-gray-300">{game.time}s</span>
                    <span className="text-[9px] text-[#39FF14] font-bold">Max {game.reward}</span>
                </div>
                
                <button className="mt-3 w-full py-2 rounded bg-gradient-to-r from-purple-900 to-slate-900 border border-white/10 hover:border-[#39FF14] hover:text-[#39FF14] text-[10px] font-bold transition-all">PLAY NOW</button>
             </div>
          ))}
       </div>
    </div>
  );
};

export default ArcadeScreen;
