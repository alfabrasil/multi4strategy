import React, { useState, useEffect } from 'react';
import { Bot, ArrowRightLeft, Search, Cpu, Zap, RefreshCcw, StopCircle, Check } from 'lucide-react';
import { PLANS, STRATEGIES } from '../../data/constants';

interface BotScreenProps {
  user: any;
  setUser: React.Dispatch<React.SetStateAction<any>>;
  botMode: string;
  setBotMode: React.Dispatch<React.SetStateAction<string>>;
  botViewStep: string;
  setBotViewStep: React.Dispatch<React.SetStateAction<string>>;
  botInvestment: string;
  setBotInvestment: React.Dispatch<React.SetStateAction<string>>;
  selectedPlan: string;
  setSelectedPlan: React.Dispatch<React.SetStateAction<string>>;
  t: any;
  getActiveBalance: () => number;
}

const BotScreen: React.FC<BotScreenProps> = ({
  user,
  setUser,
  botMode,
  setBotMode,
  botViewStep,
  setBotViewStep,
  botInvestment,
  setBotInvestment,
  selectedPlan,
  setSelectedPlan,
  t,
  getActiveBalance
}) => {
  const CYCLE_DURATION = 24 * 60 * 60; // 24h cycle
  const [viewProfit, setViewProfit] = useState(0);
  const [scanStep, setScanStep] = useState(0);
  const [simulatedTrades, setSimulatedTrades] = useState<any[]>([]);
  const [pnlHistory, setPnlHistory] = useState<any[]>([]);
  const [subCycleStart, setSubCycleStart] = useState<number | null>(null);
  const [cycleProcessingStep, setCycleProcessingStep] = useState<'idle' | 'scan' | 'analysis' | 'exec'>('idle');

  useEffect(() => {
    let interval: any = null;

    if (user.isActive) {
      setBotViewStep('running');
      interval = setInterval(() => {
        // If processing animation is running, skip regular timer logic
        if (cycleProcessingStep !== 'idle') return;

        const now = Date.now();
        const elapsedSec = Math.floor((now - (user.botStartTime || 0)) / 1000);
        const remaining = Math.max(0, CYCLE_DURATION - elapsedSec);

        const plan = PLANS.find(p => p.id === user.activePlanId) || PLANS[0];
        const dailyPercent = plan.daily;
        const dailyProfit = (user.lockedAmount * dailyPercent) / 100;
        const perCycleProfit = dailyProfit / 96;
        
        // Use persisted lastPnLTime if available, otherwise fallback to now (for immediate start) or botStartTime
        const lastPnL = user.lastPnLTime || user.botStartTime || now;
        const subElapsed = Math.floor((now - lastPnL) / 1000);
        const subProgress = Math.min(1, subElapsed / 900);
        const currentAcc = perCycleProfit * subProgress;
        
        setViewProfit(currentAcc);

        if (subElapsed >= 900) {
          // Start Cycle Animation (17s total)
          // Scan (5s) -> Analysis (5s) -> Exec (7s) -> Credit
          setCycleProcessingStep('scan');
          
          setTimeout(() => {
             setCycleProcessingStep('analysis');
             setTimeout(() => {
                setCycleProcessingStep('exec');
                setTimeout(() => {
                    // Final Logic after 17s animation
                    const r1 = Math.random();
                    const r2 = Math.random();
                    const r3 = Math.random();
                    const r4 = Math.random();
                    const total = r1 + r2 + r3 + r4;
                    const alloc = [r1, r2, r3, r4].map(r => Math.floor((r / total) * 100));

                    // Credit profit/loss to balance
                    // Random variation to simulate market PnL (-5% to +15% of expected profit)
                    const variation = (Math.random() * 0.2) - 0.05; 
                    const credit = perCycleProfit * (1 + variation);
                    
                    setUser((prev: any) => {
                       const isDemo = botMode === 'demo';
                       // Only add the profit (credit) to balance, principal remains locked
                       const nextDemo = isDemo ? prev.demoBalance + credit : prev.demoBalance;
                       const nextUsdt = isDemo ? prev.usdtBalance : prev.usdtBalance + credit;
                       return {
                          ...prev,
                          demoBalance: nextDemo,
                          usdtBalance: nextUsdt,
                          accumulatedProfit: (prev.accumulatedProfit || 0) + credit,
                          strategyAllocations: alloc,
                          lastPnLTime: Date.now() // Update reference time for next 15m cycle
                       };
                    });

                    const pnlEntry = {
                      id: Date.now(),
                      time: new Date().toLocaleTimeString(),
                      profit: `${credit >= 0 ? '+' : '-'}$${Math.abs(credit).toFixed(2)}`,
                      strategy: 'Rebalance'
                    };
                    setPnlHistory(prev => [pnlEntry, ...prev]);

                    setViewProfit(0);
                    setCycleProcessingStep('idle');
                    
                }, 7000); // Exec duration
             }, 5000); // Analysis duration
          }, 5000); // Scan duration
        }

        if (remaining <= 0) {
           finishCycle(dailyProfit);
        }
      }, 1000);
    } else {
      setBotViewStep(user.isActive ? 'running' : 'idle');
    }

    return () => clearInterval(interval);
  }, [user.isActive, user.lastPnLTime, cycleProcessingStep]); // Added cycleProcessingStep dependency

  // Simulador de Trocas (local) para evitar re-render da Home
  useEffect(() => {
    if (botViewStep === 'running') {
      const interval = setInterval(() => {
        const operations = [
            { op: 'Mining Hash', type: 'Adjust' },
            { op: 'Point Farming', type: 'Harvest' },
            { op: 'Triangular Arb', type: 'Exec' },
            { op: 'Smart Arb', type: 'Trade' }
        ];
        
        const pairs = ['BTC/USDT', 'ETH/USDT', 'SOL/USDC', 'BNB/USDT', 'MATIC/USDT', 'AVAX/USDT'];
        const dexes = ['Uniswap V3', 'PancakeSwap', 'SushiSwap', 'Curve', 'Balancer'];
        const cexes = ['Binance', 'Coinbase', 'Kraken', 'KuCoin', 'OKX'];
        
        const randomOp = operations[Math.floor(Math.random() * operations.length)];
        const pair = pairs[Math.floor(Math.random() * pairs.length)];
        const isPos = Math.random() > 0.2;
        const percent = (Math.random() * 1.5).toFixed(2);
        
        let details = '';
        let profit = '';
        
        if (randomOp.op === 'Mining Hash') {
            const hashrate = (Math.random() * 5 + 100).toFixed(2);
            details = `Hashrate ${isPos ? 'Increase' : 'Stable'} ${hashrate} EH/s`;
            profit = `+${(Math.random() * 0.05).toFixed(4)} BTC`;
        } else if (randomOp.op === 'Point Farming') {
            const protocol = ['EigenLayer', 'Blast', 'Manta', 'ZkSync'][Math.floor(Math.random() * 4)];
            details = `Farming Points on ${protocol}`;
            profit = `+${Math.floor(Math.random() * 500)} PTS`;
        } else if (randomOp.op === 'Triangular Arb') {
            const path = ['USDT->ETH->BTC->USDT', 'USDT->SOL->USDC->USDT', 'BNB->CAKE->BUSD->BNB'][Math.floor(Math.random() * 3)];
            details = `${path}`;
            profit = `+${percent}%`;
        } else {
            const dex = dexes[Math.floor(Math.random() * dexes.length)];
            const cex = cexes[Math.floor(Math.random() * cexes.length)];
            details = `Buy ${dex} -> Sell ${cex}`;
            profit = `+${percent}%`;
        }

        const newTrade = {
          id: Date.now(),
          op: randomOp.op,
          pair: pair,
          details: details,
          profit: profit,
          isPositive: isPos,
          timestamp: new Date().toLocaleTimeString()
        };

        setSimulatedTrades(prev => [newTrade, ...prev].slice(0, 8));
      }, 2000); 
      return () => clearInterval(interval);
    }
  }, [botViewStep]);

  const finishCycle = (finalProfit: number) => {
     setUser((prev: any) => {
        const isDemo = botMode === 'demo';
        // Return lockedAmount to balance when stopping
        const nextDemo = isDemo ? prev.demoBalance + prev.lockedAmount : prev.demoBalance;
        const nextUsdt = isDemo ? prev.usdtBalance : prev.usdtBalance + prev.lockedAmount;
        
        return {
           ...prev,
           isActive: false,
           activeGame: null,
           lastProfit: finalProfit,
           demoBalance: nextDemo,
           usdtBalance: nextUsdt,
           lockedAmount: 0 // Reset locked amount
        };
     });
     setBotViewStep('finished');
  };

  const handleStartBot = () => {
     const investment = parseFloat(botInvestment);
     if (!investment || investment <= 0) return;
     
     // Check balance
     const currentBalance = getActiveBalance();
     if (investment > currentBalance) {
        alert("Insufficient balance!");
        return;
     }
     
     setBotViewStep('preparing');
     
     // 1. Scan (2s)
     setScanStep(0);
     setTimeout(() => {
        // 2. Analysis (2s)
        setScanStep(1);
        setTimeout(() => {
            // 3. Exec (3s)
            setScanStep(2);
            setTimeout(() => {
                // Start Simulation
                const r1 = Math.random();
                const r2 = Math.random();
                const r3 = Math.random();
                const r4 = Math.random();
                const total = r1 + r2 + r3 + r4;
                const alloc = [r1, r2, r3, r4].map(r => Math.floor((r / total) * 100));

                setUser((prev: any) => {
                   const isDemo = botMode === 'demo';
                   // Deduct investment from balance immediately
                   const nextDemo = isDemo ? prev.demoBalance - investment : prev.demoBalance;
                   const nextUsdt = isDemo ? prev.usdtBalance : prev.usdtBalance - investment;
                   
                   return {
                       ...prev,
                       isActive: true,
                       lockedAmount: investment,
                       activePlanId: selectedPlan,
                       botStartTime: Date.now(),
                       strategyAllocations: alloc,
                       demoBalance: nextDemo,
                       usdtBalance: nextUsdt,
                       lastPnLTime: Date.now()
                   };
                });
                setSubCycleStart(Date.now());
            }, 3000);
        }, 2000);
     }, 2000);
  };

  const handleStopBot = () => {
     // When manually stopping, return principal and current accrued profit
     const currentP = viewProfit;
     finishCycle(currentP);
  };

  const handleNewCycle = () => {
     setBotViewStep('idle');
     setScanStep(0);
     setViewProfit(0);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleInvestmentChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let v = e.target.value.replace(',', '.').replace(/[^\d.]/g, '');
    const parts = v.split('.');
    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
    setBotInvestment(v);
  };

  return (
    <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in">
       <div className="flex bg-black/40 p-1 rounded-xl border border-white/10 mb-4">
          <button 
             onClick={() => setBotMode('demo')} 
             className={`flex-1 py-3 rounded-lg text-xs font-bold transition-all flex flex-col items-center ${botMode === 'demo' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500'}`}
          >
             <span>DEMO</span>
             <span className="text-[10px] font-mono">${user.demoBalance.toFixed(2)}</span>
          </button>
          <button 
             onClick={() => setBotMode('live')} 
             className={`flex-1 py-3 rounded-lg text-xs font-bold transition-all flex flex-col items-center ${botMode === 'live' ? 'bg-[#39FF14] text-black shadow-lg' : 'text-gray-500'}`}
          >
             <span>LIVE</span>
             <span className="text-[10px] font-mono">${user.usdtBalance.toFixed(2)}</span>
          </button>
       </div>

       {botViewStep === 'idle' && (
          <div className="bg-slate-900 border border-white/5 rounded-2xl p-6 shadow-2xl relative overflow-hidden animate-fade-in">
              <div className="flex flex-col items-center text-center mb-6">
                 <div className="w-12 h-12 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center mb-3">
                    <Bot size={24} className="text-blue-400" />
                 </div>
                 <h3 className="text-lg font-bold text-white">{t.bot_config_title}</h3>
                 <p className="text-xs text-gray-400 mt-1">{t.bot_config_desc}</p>
              </div>

              <div className="space-y-5">
                 <div>
                    <p className="text-[10px] text-gray-500 uppercase font-bold mb-2">{t.select_plan}</p>
                    <div className="grid grid-cols-3 gap-2">
                       {PLANS.map(p => (
                          <div 
                            key={p.id} 
                            onClick={() => setSelectedPlan(p.id)}
                            className={`p-2 rounded-lg border cursor-pointer transition-all ${selectedPlan === p.id ? `border-[#39FF14] bg-slate-800` : 'border-white/5 bg-black/20 opacity-60'}`}
                          >
                             <div className={`text-[9px] px-1 rounded w-fit mb-1 ${p.color} text-white`}>{p.roi}</div>
                             <div className="text-xs font-bold text-white">{p.label}</div>
                          </div>
                       ))}
                    </div>
                 </div>

                 <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold text-xl">$</span>
                    <input 
                      type="text"
                      inputMode="decimal"
                      pattern="[0-9]*[.,]?[0-9]*"
                       value={botInvestment} 
                      onChange={handleInvestmentChange} 
                       placeholder="0.00" 
                       className="w-full bg-black/50 border border-white/10 rounded-xl py-5 pl-10 pr-16 text-white font-black text-3xl focus:border-blue-500 focus:outline-none transition-colors" 
                    />
                    <button onClick={() => setBotInvestment(getActiveBalance().toString())} className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] bg-slate-800 px-3 py-1.5 rounded text-blue-400 font-bold border border-blue-500/30">MAX</button>
                 </div>

                 <div className="grid grid-cols-3 gap-2">
                    {[50, 100, 500].map(val => (
                       <button 
                          key={val} 
                          onClick={() => setBotInvestment(val.toString())}
                          className="bg-slate-800 py-3 rounded-lg text-xs font-bold text-gray-300 border border-white/5 active:scale-95 transition-all"
                       >
                          ${val}
                       </button>
                    ))}
                 </div>

                 <button 
                    onClick={handleStartBot} 
                    className="w-full py-4 bg-blue-600 rounded-xl text-white font-bold uppercase tracking-wider hover:bg-blue-500 active:scale-95 transition-all flex items-center justify-center space-x-2 shadow-lg shadow-blue-900/20"
                 >
                    <span>{t.startOp}</span>
                    <ArrowRightLeft size={18} />
                 </button>
              </div>
          </div>
       )}

       {botViewStep === 'preparing' && (
          <div className="flex flex-col items-center justify-center h-[400px] space-y-8 animate-fade-in">
             <div className="flex justify-between w-full max-w-xs px-8">
                <div className={`flex flex-col items-center space-y-2 ${scanStep >= 0 ? 'text-white' : 'text-gray-600'}`}>
                   <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${scanStep >= 0 ? 'border-blue-500 bg-blue-500/20 text-blue-400' : 'border-gray-700'}`}>
                      <Search size={18} />
                   </div>
                   <span className="text-[10px] uppercase font-bold">{t.scan}</span>
                </div>
                <div className={`h-0.5 w-10 bg-gray-800 self-center mt-[-20px] ${scanStep >= 1 ? 'bg-blue-500' : ''}`} />
                <div className={`flex flex-col items-center space-y-2 ${scanStep >= 1 ? 'text-white' : 'text-gray-600'}`}>
                   <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${scanStep >= 1 ? 'border-purple-500 bg-purple-500/20 text-purple-400' : 'border-gray-700'}`}>
                      <Cpu size={18} />
                   </div>
                   <span className="text-[10px] uppercase font-bold">{t.analysis}</span>
                </div>
                <div className={`h-0.5 w-10 bg-gray-800 self-center mt-[-20px] ${scanStep >= 2 ? 'bg-blue-500' : ''}`} />
                <div className={`flex flex-col items-center space-y-2 ${scanStep >= 2 ? 'text-white' : 'text-gray-600'}`}>
                   <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${scanStep >= 2 ? 'border-[#39FF14] bg-[#39FF14]/20 text-[#39FF14]' : 'border-gray-700'}`}>
                      <Zap size={18} />
                   </div>
                   <span className="text-[10px] uppercase font-bold">{t.exec}</span>
                </div>
             </div>
             <p className="text-gray-400 text-sm">{t.preparing}</p>
          </div>
       )}

       {botViewStep === 'running' && (
          <div className="space-y-6 animate-fade-in">
             <div className="flex justify-between items-center px-4 py-2 bg-slate-900 rounded-full border border-white/5">
                <div className="flex items-center space-x-2">
                   <span className="relative flex h-2 w-2">
                     <span className="relative inline-flex rounded-full h-2 w-2 bg-[#39FF14] animate-ping"></span>
                     <span className="relative inline-flex rounded-full h-2 w-2 bg-[#39FF14]"></span>
                   </span>
                   <span className="text-[10px] font-bold text-gray-300">SYSTEM RUNNING</span>
                </div>
                <div className="flex space-x-1">
                   <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                   <div className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse delay-75"></div>
                   <div className="w-1.5 h-1.5 rounded-full bg-[#39FF14] animate-pulse delay-150"></div>
                </div>
             </div>

             <div className="bg-slate-900 border border-white/10 rounded-3xl p-6 shadow-xl relative overflow-hidden group">
                {cycleProcessingStep !== 'idle' && (
                   <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center space-y-4 animate-fade-in">
                      <div className="relative">
                         {cycleProcessingStep === 'scan' && (
                            <div className="w-20 h-20 rounded-full border-4 border-blue-500 flex items-center justify-center animate-spin-slow">
                               <Search size={32} className="text-blue-500" />
                            </div>
                         )}
                         {cycleProcessingStep === 'analysis' && (
                            <div className="w-20 h-20 rounded-full border-4 border-purple-500 flex items-center justify-center animate-pulse">
                               <Cpu size={32} className="text-purple-500" />
                            </div>
                         )}
                         {cycleProcessingStep === 'exec' && (
                            <div className="w-20 h-20 rounded-full border-4 border-[#39FF14] flex items-center justify-center animate-bounce">
                               <Zap size={32} className="text-[#39FF14]" />
                            </div>
                         )}
                      </div>
                      <div className="text-center">
                         <h3 className="text-xl font-bold text-white uppercase tracking-widest">
                            {cycleProcessingStep === 'scan' && t.scan}
                            {cycleProcessingStep === 'analysis' && t.analysis}
                            {cycleProcessingStep === 'exec' && t.exec}
                         </h3>
                         <p className="text-xs text-gray-400 animate-pulse">Processing Cycle...</p>
                      </div>
                   </div>
                )}
                
                <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10"></div>
                <div className="flex justify-between items-start mb-8 relative z-10">
                   <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">{t.invested}</p>
                      <p className="text-xl font-mono text-white font-bold">${user.lockedAmount.toFixed(2)}</p>
                   </div>
                   <div className="text-right">
                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mb-1">{t.next_update}</p>
                 <p className="text-xl font-mono text-amber-400 font-bold">{formatTime(Math.max(0, 900 - Math.floor((Date.now() - (user.lastPnLTime || user.botStartTime || Date.now())) / 1000)))}</p>
                   </div>
                </div>

                <div className="bg-black/40 rounded-2xl p-6 text-center border border-white/5 relative overflow-hidden backdrop-blur-sm">
                   <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#39FF14] to-transparent opacity-50 animate-linear-progress"></div>
                   <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-2">{t.unrealized_profit}</p>
                   <p className="text-4xl font-black text-[#39FF14] tracking-tight drop-shadow-[0_0_10px_rgba(57,255,20,0.3)]">
                      +${viewProfit.toFixed(4)}
                   </p>
                   <p className="text-xs text-[#39FF14]/50 mt-1 font-mono">
                      ({user.lockedAmount > 0 ? ((viewProfit / user.lockedAmount) * 100).toFixed(4) : '0.0000'}%)
                   </p>
                </div>
             </div>

             {/* Strategies Allocation */}
             <div className="grid grid-cols-2 gap-3">
                {STRATEGIES.map((s, i) => (
                   <div key={s.id} className={`bg-black/40 p-3 rounded-lg border border-white/5 relative overflow-hidden`}>
                      <div className="flex justify-between items-center mb-2 relative z-10">
                         <s.icon size={14} className={s.color} />
                         <span className="text-[10px] text-gray-500">{s.risk}</span>
                      </div>
                      <p className="text-xs text-gray-300 font-bold relative z-10">{s.name}</p>
                      <div className="w-full h-1.5 bg-gray-800 rounded mt-2 overflow-hidden relative z-10">
                         <div 
                            className={`h-full ${s.bg} transition-all duration-1000`} 
                            style={{ width: `${(user.strategyAllocations && user.strategyAllocations[i]) ? user.strategyAllocations[i] * 2.5 : 0}%` }} // Scale for visual
                         />
                      </div>
                      <p className="text-[9px] text-right text-gray-400 mt-1 relative z-10">{user.strategyAllocations ? user.strategyAllocations[i] : 0}% Alloc</p>
                   </div>
                ))}
             </div>

             {/* PnL History Container (New) */}
             {pnlHistory.length > 0 && (
                <div className="bg-slate-900/50 rounded-xl border border-white/10 p-4 animate-fade-in">
                   <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center justify-between">
                      <span>Profit & Loss History</span>
                      <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/30">15m Updates</span>
                   </h4>
                   <div className="space-y-2 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
                      {pnlHistory.map((pnl, idx) => (
                         <div key={idx} className="flex justify-between items-center text-xs border-b border-white/5 pb-1">
                            <span className="text-gray-500 font-mono text-[10px]">{pnl.time}</span>
                            <span className="text-gray-300 text-[10px]">{pnl.type || 'Rebalance'}</span>
                            <span className="text-[#39FF14] font-bold font-mono">{pnl.profit}</span>
                         </div>
                      ))}
                   </div>
                </div>
             )}

             {/* Rich Trade Simulator */}
             <div className="bg-slate-900/80 rounded-xl border border-white/10 p-4 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-2 opacity-10 pointer-events-none">
                    <Zap size={60} className="text-[#39FF14]" />
                </div>
                <h4 className="text-xs font-bold text-white uppercase mb-3 flex items-center z-10 relative">
                  <RefreshCcw size={12} className="mr-2 text-[#B026FF] animate-spin-slow"/>
                  {t.sim_trades}
                </h4>
                <div className="space-y-2 max-h-60 overflow-hidden relative z-10">
                  {simulatedTrades.map((trade: any) => (
                    <div key={trade.id} className="flex flex-col text-xs border-b border-white/5 pb-2 mb-1 last:border-0 animate-fade-in-left">
                      <div className="flex justify-between items-center mb-1">
                         <div className="flex items-center space-x-2">
                             <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${trade.isPositive ? 'bg-[#39FF14]/10 text-[#39FF14] border border-[#39FF14]/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>{trade.op}</span>
                             <span className="text-gray-500 text-[9px] font-mono">{trade.timestamp}</span>
                         </div>
                         <span className={`font-mono font-bold ${trade.isPositive ? 'text-[#39FF14]' : 'text-red-500'}`}>
                           {trade.profit}
                         </span>
                      </div>
                      <div className="flex justify-between items-center">
                          <span className="text-gray-400 font-mono text-[10px] truncate max-w-[70%] tracking-tight">{trade.details}</span>
                          <span className="text-[#B026FF] font-bold text-[10px]">{trade.pair}</span>
                      </div>
                    </div>
                  ))}
                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900 via-slate-900/80 to-transparent pointer-events-none"/>
                </div>
             </div>

             <button 
                onClick={handleStopBot}
                className="w-full py-4 bg-red-600/90 hover:bg-red-600 rounded-xl text-white font-bold uppercase tracking-wider flex items-center justify-center space-x-2 shadow-lg shadow-red-900/30 active:scale-95 transition-all"
             >
                <StopCircle size={20} />
                <span>{t.stop_bot}</span>
             </button>
          </div>
       )}

       {botViewStep === 'finished' && (
          <div className="flex flex-col items-center justify-center min-h-[400px] space-y-8 animate-fade-in">
             <div className="relative">
                <div className="w-24 h-24 rounded-full bg-[#39FF14]/10 flex items-center justify-center">
                   <div className="w-16 h-16 rounded-full bg-[#39FF14] flex items-center justify-center shadow-[0_0_25px_#39FF14]">
                      <Check size={32} className="text-black" strokeWidth={3} />
                   </div>
                </div>
             </div>

             <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-2">{t.finished}</h2>
                <p className="text-4xl font-black text-white">+${(user.lastProfit || viewProfit).toFixed(2)}</p>
             </div>

             <div className="flex w-full space-x-4">
                <div className="flex-1 bg-slate-900 p-4 rounded-xl border border-white/5 text-center">
                   <p className="text-[10px] text-gray-500 uppercase font-bold">{t.invested}</p>
                   <p className="text-sm font-mono text-white mt-1">${user.lockedAmount.toFixed(2)}</p>
                </div>
                <div className="flex-1 bg-slate-900 p-4 rounded-xl border border-white/5 text-center">
                   <p className="text-[10px] text-gray-500 uppercase font-bold">{t.return_total}</p>
                   <p className="text-sm font-mono text-blue-400 mt-1">{user.lockedAmount > 0 ? (( (user.lastProfit || viewProfit) / user.lockedAmount ) * 100).toFixed(2) : 0}%</p>
                </div>
             </div>

             <button 
                onClick={handleNewCycle}
                className="w-full py-4 bg-blue-600 rounded-xl text-white font-bold uppercase tracking-wider hover:bg-blue-500 active:scale-95 transition-all shadow-lg"
             >
                {t.new_cycle}
             </button>
          </div>
       )}
    </div>
  );
};

export default BotScreen;
