import { useState, useEffect } from 'react';
import { 
  Home, 
  Gamepad2, 
  Wallet, 
  Menu as MenuIcon, 
  Zap, 
  User, 
  Bell, 
  Headset, 
  Globe, 
  Settings, 
  ChevronRight,
  Activity,
  LogOut,
  Edit3,
  Lock,
  CheckCircle,
  Send,
  X,
  Mail,
  Clock,
  Bot,
  MessageCircle,
  Users
} from 'lucide-react';

import { CRYPTO_RATES, STRATEGIES, WALLET_OPTIONS, DEFAULT_USER } from './data/constants';
import { LANGUAGES, ALL_LANGUAGES } from './i18n';
import ArcadeScreen from './components/Arcade';
import WalletScreen from './components/Wallet';
import BotScreen from './components/Bot';
import PnLHistory from './components/PnLHistory';

// --- Componente Principal ---
export default function Multi4StrategyApp() {
  // Estado Global
  const [activeTab, setActiveTab] = useState('home'); 
  const [subTab, setSubTab] = useState<string | null>(null); 
  const [lang, setLang] = useState('pt');
  
  // Estado do Usuário e Financeiro (Com tratamento de erro para LocalStorage)
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('m4s_user_v13'); // Bump version to clear potential bad data
      return saved ? JSON.parse(saved) : DEFAULT_USER;
    } catch (e) {
      console.error("Erro ao carregar dados do usuário, resetando...", e);
      return DEFAULT_USER;
    }
  });

  // Estado do Bot
  const [botMode, setBotMode] = useState('demo');
  const [botViewStep, setBotViewStep] = useState(user.isActive ? 'running' : 'idle'); 
  const [botInvestment, setBotInvestment] = useState('');
  const [selectedPlan, setSelectedPlan] = useState('low');
  const [avatarSkins, setAvatarSkins] = useState<any[]>([]);

  // Estado do Arcade
  const [activeGame, setActiveGame] = useState(null);

  // Estado de Notificações
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  const addNotification = (title: string, msg: string, type: 'success' | 'info' | 'warning' | 'error' = 'info') => {
    setNotifications(prev => [
      { id: Date.now(), title, msg, time: 'Just now', type },
      ...prev
    ]);
  };

  // Resolve as traduções
  const t = (LANGUAGES as any)[lang] || LANGUAGES['en'];

  // Efeitos
  useEffect(() => {
    const resetDone = localStorage.getItem('m4s_reset_done');
    if (!resetDone) {
      localStorage.clear();
      localStorage.setItem('m4s_reset_done', '1');
      window.location.reload();
    }
  }, []);
  useEffect(() => {
    localStorage.setItem('m4s_user_v13', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    setNotifications([
      { id: 1, title: 'Earnings', msg: 'Daily ROI of 0.8% applied to Wallet.', time: '2h ago', type: 'success' },
      { id: 2, title: 'Team', msg: 'User @crypto_king joined your Level 2.', time: '5h ago', type: 'info' },
    ]);
  }, []);

  // Skins de Avatar (carrega de /public/assets/sprites/manifest.json se existir)
  useEffect(() => {
    const loadSkins = async () => {
      try {
        const res = await fetch('/assets/sprites/manifest.json', { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) setAvatarSkins(data);
        }
      } catch (_) {}
    };
    loadSkins();
  }, []);

  // (simulador movido para o componente Bot para evitar re-render da Home)

  const formatCurrency = (val: number, isM4S = false) => {
    if (isNaN(val)) return "$0.00";
    if (isM4S) return `${Math.floor(val).toLocaleString()} M4S`;
    return `$${val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const getActiveBalance = () => botMode === 'demo' ? user.demoBalance : user.usdtBalance;

  // --- COMPONENTES INTERNOS (DEFINIDOS DENTRO DO ESCOPO) ---

  const TopBar = () => (
    <div className="sticky top-0 z-50 pt-safe-top pb-3 px-5 bg-slate-950/95 backdrop-blur-xl border-b border-white/10 shadow-lg w-full">
      <div className="flex justify-between items-center h-12">
        <div className="flex items-center space-x-3">
           <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-black border border-[#39FF14]/50 flex items-center justify-center shadow-[0_0_12px_rgba(57,255,20,0.3)]">
              <Zap size={18} className="text-[#39FF14] fill-current" />
           </div>
           <span className="font-bold text-xl tracking-wider text-white">Multi4Strategy</span>
        </div>
        <div className="flex items-center space-x-4">
          <button onClick={() => { setActiveTab('4bot'); setSubTab(null); }} className={`w-3 h-3 rounded-full ${user.isActive ? 'bg-[#39FF14] shadow-[0_0_10px_#39FF14]' : 'bg-red-500 shadow-[0_0_10px_red]'} transition-all cursor-pointer`} />
          <div className="relative cursor-pointer" onClick={() => setShowNotifPanel(!showNotifPanel)}>
            <Bell size={24} className="text-gray-300 hover:text-white transition-colors" />
            {notifications.length > 0 && <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-slate-950" />}
          </div>
          <div onClick={() => { setActiveTab('menu'); setSubTab('support'); }} className="cursor-pointer">
             <Headset size={24} className="text-gray-300 hover:text-[#B026FF] transition-colors" />
          </div>
        </div>
      </div>
      {showNotifPanel && (
        <div className="absolute top-14 right-2 w-72 bg-slate-900/95 border border-purple-500/30 rounded-xl shadow-2xl p-4 z-50 backdrop-blur-xl animate-fade-in">
           <div className="flex justify-between items-center mb-3">
              <h4 className="text-xs font-bold text-gray-400 uppercase">Notifications</h4>
              <button onClick={() => setShowNotifPanel(false)}><X size={14} className="text-gray-500"/></button>
           </div>
           <div className="space-y-3 max-h-60 overflow-y-auto">
              {notifications.map(n => (
                 <div key={n.id} className="bg-black/40 p-2 rounded-lg border border-white/5">
                    <div className="flex justify-between items-start">
                       <span className={`text-xs font-bold ${n.type === 'success' ? 'text-[#39FF14]' : 'text-[#B026FF]'}`}>{n.title}</span>
                       <span className="text-[9px] text-gray-500">{n.time}</span>
                    </div>
                    <p className="text-xs text-gray-300 mt-1">{n.msg}</p>
                 </div>
              ))}
           </div>
        </div>
      )}
    </div>
  );

  const BottomNav = () => {
    const navItems = [
      { id: 'home', icon: Home, label: t.home },
      { id: 'arcade', icon: Gamepad2, label: t.arcade },
      { id: '4bot', icon: Zap, label: t.bot, isMain: true },
      { id: 'wallet', icon: Wallet, label: t.wallet },
      { id: 'menu', icon: MenuIcon, label: t.menu },
    ];
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-slate-950/90 backdrop-blur-xl border-t border-white/5 pb-safe-bottom z-50">
        <div className="flex justify-around items-end h-16 pb-2 max-w-md mx-auto relative">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            if (item.isMain) {
              return (
                <button key={item.id} onClick={() => { setActiveTab(item.id); setSubTab(null); }} className="relative -top-6 group">
                  <div className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 ${isActive ? 'bg-slate-900 border-2 border-[#B026FF] shadow-[0_0_20px_#B026FF]' : 'bg-slate-800 border border-gray-700 shadow-lg'}`}>
                    <item.icon size={28} className={isActive ? 'text-[#39FF14]' : 'text-purple-400'} />
                  </div>
                  <span className={`text-[10px] absolute -bottom-4 left-1/2 transform -translate-x-1/2 font-bold tracking-wider ${isActive ? 'text-[#39FF14]' : 'text-gray-500'}`}>{item.label}</span>
                </button>
              );
            }
            return (
              <button key={item.id} onClick={() => { setActiveTab(item.id); setSubTab(null); }} className="flex flex-col items-center space-y-1 w-12">
                <item.icon size={20} className={`transition-colors ${isActive ? 'text-[#B026FF]' : 'text-gray-500'}`} />
                <span className={`text-[10px] font-medium transition-colors ${isActive ? 'text-white' : 'text-gray-600'}`}>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const HomeScreen = () => {
    const [showM4S, setShowM4S] = useState(false);

    return (
      <div className="p-4 space-y-4 pb-24 animate-fade-in flex flex-col min-h-full">
         <div className="w-full bg-black/50 backdrop-blur-md border border-white/10 rounded-lg overflow-hidden py-2 flex items-center mb-2">
            <div className="animate-marquee flex space-x-6 px-4 whitespace-nowrap">
              {[...CRYPTO_RATES, ...CRYPTO_RATES].map((coin, idx) => (
                <div key={idx} className="flex items-center space-x-2 text-xs font-mono">
                  <span className="font-bold text-gray-300">{coin.symbol}</span>
                  <span className={coin.change >= 0 ? "text-[#39FF14]" : "text-red-500"}>
                    ${coin.price.toLocaleString()} ({coin.change > 0 ? '+' : ''}{coin.change}%)
                  </span>
                </div>
              ))}
            </div>
         </div>

         <div className="flex items-center space-x-3 mb-2">
            <button onClick={() => { setActiveTab('menu'); setSubTab('settings'); }} className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-700 to-gray-600 flex items-center justify-center border border-white/10 overflow-hidden cursor-pointer">
               { (user as any).avatarSkin ? (
                 <img src={(user as any).avatarSkin} alt="avatar" className="w-full h-full object-cover" />
               ) : (
                 <div className={`w-full h-full bg-gradient-to-br ${user.avatarId===1 ? 'from-purple-500 to-blue-500' : 'from-green-500 to-teal-500'}`} />
               )}
            </button>
            <div>
               <p className="text-xs text-gray-400">{t.welcomeBack}</p>
               <h2 className="text-lg font-bold text-white">{user.name}</h2>
            </div>
         </div>

         <div className="grid grid-cols-3 gap-2">
            {[
              { label: t.deposited, value: user.deposited, color: 'text-blue-300' },
              { label: t.team_earnings, value: user.teamEarnings, color: 'text-purple-300' },
              { label: t.available_withdraw, value: user.usdtBalance, color: 'text-[#39FF14]', highlight: true }
            ].map((item, idx) => (
              <div 
                key={idx} 
                onClick={() => setShowM4S(!showM4S)}
                className={`bg-slate-900/80 rounded-xl p-2 border ${item.highlight ? 'border-[#39FF14]/30' : 'border-white/5'} text-center cursor-pointer hover:bg-slate-800 transition-all`}
              >
                 <p className="text-[9px] text-gray-400 mb-1 uppercase tracking-tighter truncate">{item.label}</p>
                 <div className="flex flex-col items-center justify-center h-12">
                    <span className={`font-bold leading-none ${showM4S ? 'text-xs ' + item.color : 'text-sm ' + item.color}`}>
                        {showM4S ? formatCurrency(item.value * 1000, true) : formatCurrency(item.value)}
                    </span>
                    <span className={`font-bold mt-1 leading-none ${!showM4S ? 'text-[9px] text-gray-500' : 'text-[9px] ' + item.color}`}>
                        {!showM4S ? formatCurrency(item.value * 1000, true) : formatCurrency(item.value)}
                    </span>
                 </div>
              </div>
            ))}
         </div>

         <div onClick={() => setActiveTab('4bot')} className="cursor-pointer">
            <div className="flex justify-between items-end mb-2 px-1">
               <h3 className="text-xs font-bold text-white uppercase flex items-center">
                  <Activity size={12} className="mr-1 text-[#39FF14]" />
                  Live Operations
               </h3>
               <span className={`text-[9px] ${user.isActive ? 'text-[#39FF14]' : 'text-gray-500'}`}>
                 {user.isActive ? '● System Running' : '● System Idle'}
               </span>
            </div>
            
            <div className="bg-black/40 border border-white/10 rounded-xl p-4 space-y-4 shadow-inner">
               <div className="flex space-x-2 h-auto min-h-[8rem] items-end justify-between px-1">
                  {STRATEGIES.map((s, i) => {
                    const baseHeight = user.isActive ? (user.strategyAllocations && user.strategyAllocations[i]) : 5;
                    const visualHeight = Math.min(100, (baseHeight * 2));
                    
                    return (
                      <div key={s.id} className="flex flex-col items-center w-1/4">
                         <div className="text-[10px] text-white font-bold mb-2 uppercase tracking-wide drop-shadow-md">{s.risk}</div>
                         <div className="w-full bg-slate-800 rounded-t-sm relative overflow-hidden h-16 flex items-end border-b border-white/5">
                            <div 
                              className={`w-full ${s.bg} opacity-90 shadow-[0_0_10px_currentColor]`} 
                              style={{ height: `${visualHeight}%` }} 
                            />
                         </div>
                         <div className={`text-[9px] font-bold mt-1 ${s.color}`}>{s.name.split(' ')[0]}</div>
                         <div className="text-[8px] text-gray-400">{user.strategyAllocations ? (user.strategyAllocations[i] || 0) : 0}%</div>
                      </div>
                    );
                  })}
               </div>
               
               <div className="flex justify-between items-center pt-2 border-t border-white/5">
                  <span className="text-[10px] text-gray-500">Total Allocated: {(user.strategyAllocations || []).reduce((a: number, b: number) => a + (b || 0), 0)}%</span>
                  <div className="flex items-center text-[#39FF14] text-xs font-bold">
                     Go to 4BOT <ChevronRight size={12} />
                  </div>
               </div>
            </div>

            {/* Histórico de PnL na Home */}
            <PnLHistory history={user.pnlHistory || []} />
         </div>

         <div className="mt-auto pt-6 text-center">
            <div className="inline-flex items-center space-x-1 text-[10px] text-gray-600 bg-black/20 px-3 py-1 rounded-full">
               <Clock size={10} />
               <span>{t.last_login}: {new Date(user.lastLogin).toLocaleString()}</span>
            </div>
         </div>
      </div>
    );
  };

  const MenuScreen = () => {
    if (subTab === 'team') {
       return (
          <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in">
             <div className="flex items-center space-x-2 mb-4">
                <button onClick={() => setSubTab(null)}><ChevronRight className="rotate-180 text-gray-400"/></button>
                <h2 className="text-xl font-bold text-white">My Team</h2>
             </div>
             <div className="grid grid-cols-3 gap-2">
                {[{l:'Total',v:142, c:'text-white'}, {l:'Active',v:89, c:'text-[#39FF14]'}, {l:'Inactive',v:53, c:'text-red-400'}].map((i, idx) => (
                   <div key={idx} className="bg-slate-900 p-2 rounded-lg text-center border border-white/5">
                      <p className="text-[10px] text-gray-500">{i.l}</p>
                      <p className={`text-lg font-bold ${i.c}`}>{i.v}</p>
                   </div>
                ))}
             </div>
             <div className="bg-black/40 p-3 rounded-xl border border-dashed border-gray-600 flex justify-between items-center">
                <span className="text-xs text-gray-400 font-mono">m4s.io/u/{user.name.toLowerCase()}</span>
                <button className="text-[10px] bg-purple-600 px-2 py-1 rounded text-white">COPY</button>
             </div>
             <div className="space-y-2">
                <h3 className="text-sm font-bold text-gray-400 uppercase">Network Levels</h3>
                {[{lvl: 1, p: 15, m: 12}, {lvl: 2, p: 7, m: 24}, {lvl: 3, p: 5, m: 45}, {lvl: 4, p: 5, m: 8}, {lvl: 5, p: 3, m: 0}].map((l) => (
                   <div key={l.lvl} className="bg-slate-800 p-3 rounded-lg flex justify-between items-center border border-white/5">
                      <div className="flex items-center space-x-3"><div className="w-6 h-6 rounded bg-purple-900/50 flex items-center justify-center text-xs text-purple-200 font-bold">{l.lvl}</div><div className="text-xs"><p className="text-white font-bold">Level {l.lvl}</p><p className="text-gray-500">{l.p}% Commission</p></div></div><span className="text-xs text-gray-300">{l.m} Members</span>
                   </div>
                ))}
             </div>
          </div>
       );
    }

    if (subTab === 'support') {
       const [supportMode, setSupportMode] = useState('menu'); // menu, ai, agent
       const [queuePos, setQueuePos] = useState(5);

       useEffect(() => {
         if (supportMode === 'agent') {
            const timer = setInterval(() => setQueuePos(p => p > 1 ? p - 1 : 1), 5000);
            return () => clearInterval(timer);
         }
       }, [supportMode]);

       if (supportMode === 'menu') {
         return (
           <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in">
              <div className="flex items-center space-x-2 mb-4">
                 <button onClick={() => setSubTab(null)}><ChevronRight className="rotate-180 text-gray-400"/></button>
                 <h2 className="text-xl font-bold text-white">Online Support</h2>
              </div>
              <div className="grid grid-cols-1 gap-4">
                 <button onClick={() => setSupportMode('ai')} className="bg-slate-900 p-5 rounded-2xl border border-purple-500/30 flex items-center space-x-4 hover:bg-slate-800 transition-all">
                    <div className="w-12 h-12 rounded-full bg-purple-600 flex items-center justify-center shadow-[0_0_15px_#B026FF]"><Bot size={24} className="text-white"/></div>
                    <div className="text-left">
                       <h3 className="font-bold text-white">AI Assistant</h3>
                       <p className="text-xs text-gray-400">Withdrawal, Deposit, 4BOT doubts.</p>
                    </div>
                 </button>
                 <button onClick={() => setSupportMode('agent')} className="bg-slate-900 p-5 rounded-2xl border border-[#39FF14]/30 flex items-center space-x-4 hover:bg-slate-800 transition-all">
                    <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center shadow-[0_0_15px_#39FF14]"><Headset size={24} className="text-white"/></div>
                    <div className="text-left">
                       <h3 className="font-bold text-white">Human Agent</h3>
                       <p className="text-xs text-gray-400">Status: Busy (Queue: 5)</p>
                    </div>
                 </button>
              </div>
           </div>
         );
       }

       return (
          <div className="p-4 space-y-4 pb-24 h-full overflow-y-auto animate-fade-in flex flex-col h-screen">
             <div className="flex items-center space-x-2 mb-2">
                <button onClick={() => setSupportMode('menu')}><ChevronRight className="rotate-180 text-gray-400"/></button>
                <h2 className="text-xl font-bold text-white">{supportMode === 'ai' ? 'AI Assistant' : 'Live Support'}</h2>
             </div>

             <div className="flex-1 bg-slate-900 rounded-2xl border border-white/5 p-4 flex flex-col relative overflow-hidden">
                <div className="flex-1 space-y-4 overflow-y-auto pb-4">
                   {/* Messages */}
                   {supportMode === 'agent' && (
                     <>
                        <div className="flex justify-center"><span className="text-[10px] bg-yellow-500/20 text-yellow-500 px-2 py-1 rounded-full">All agents busy. Your queue position: {queuePos}</span></div>
                        <div className="flex items-start space-x-2">
                           <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center"><Headset size={14} className="text-white"/></div>
                           <div className="bg-slate-800 p-3 rounded-r-xl rounded-bl-xl text-xs text-gray-200 max-w-[85%]">
                              Welcome! Join our official Telegram group while you wait: <br/>
                              <span className="text-blue-400 underline cursor-pointer">t.me/multi4strategy_official</span> <br/><br/>
                              Please wait, an agent will be with you shortly.
                           </div>
                        </div>
                     </>
                   )}
                   {supportMode === 'ai' && (
                      <div className="flex items-start space-x-2">
                         <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center"><Bot size={14} className="text-white"/></div>
                         <div className="bg-slate-800 p-3 rounded-r-xl rounded-bl-xl text-xs text-gray-200 max-w-[85%]">
                            Hi! I'm the M4S AI. What do you need help with?
                            <div className="mt-2 space-y-1">
                               <div className="bg-black/30 p-2 rounded cursor-pointer hover:bg-black/50">How to deposit?</div>
                               <div className="bg-black/30 p-2 rounded cursor-pointer hover:bg-black/50">How 4BOT works?</div>
                               <div className="bg-black/30 p-2 rounded cursor-pointer hover:bg-black/50">Withdrawal limits?</div>
                            </div>
                         </div>
                      </div>
                   )}
                </div>
                <div className="pt-2 border-t border-white/10 flex space-x-2">
                   <input type="text" placeholder="Type your message..." className="flex-1 bg-black/50 rounded-lg px-3 py-2 text-xs text-white outline-none" />
                   <button className="bg-[#39FF14] p-2 rounded-lg text-black"><Send size={16}/></button>
                </div>
             </div>
          </div>
       );
    }

    if (subTab === 'languages') {
       return (
          <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in">
             <div className="flex items-center space-x-2 mb-4">
                <button onClick={() => setSubTab(null)}><ChevronRight className="rotate-180 text-gray-400"/></button>
                <h2 className="text-xl font-bold text-white">{t.languages}</h2>
             </div>
             <div className="space-y-2">
                {ALL_LANGUAGES.map((l) => (
                   <button 
                     key={l.code}
                     onClick={() => setLang(l.code)}
                     className={`w-full p-4 rounded-xl border flex justify-between items-center transition-all ${lang === l.code ? 'bg-purple-900/30 border-[#B026FF] shadow-[0_0_15px_rgba(176,38,255,0.2)]' : 'bg-slate-900 border-white/5 hover:bg-slate-800'}`}
                   >
                      <div className="flex items-center space-x-3">
                         <span className="text-2xl">{l.flag}</span>
                         <span className={`text-sm font-bold ${lang === l.code ? 'text-white' : 'text-gray-400'}`}>{l.label}</span>
                      </div>
                      {lang === l.code && <CheckCircle size={18} className="text-[#39FF14]" />}
                   </button>
                ))}
             </div>
          </div>
       );
    }

    if (subTab === 'settings') {
       return (
          <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in">
             <div className="flex items-center space-x-2 mb-4">
                <button onClick={() => setSubTab(null)}><ChevronRight className="rotate-180 text-gray-400"/></button>
                <h2 className="text-xl font-bold text-white">{t.settings}</h2>
             </div>

             {/* Profile Section */}
             <div className="space-y-4">
                <h3 className="text-xs text-gray-500 uppercase tracking-widest font-bold">Profile</h3>
                <div className="flex items-center space-x-4">
                   <div className="relative group cursor-pointer" onClick={() => setUser((p: any) => ({...p, avatarId: p.avatarId === 1 ? 2 : 1}))}>
                      <div className={`w-20 h-20 rounded-full overflow-hidden flex items-center justify-center bg-slate-800`}>
                         { (user as any).avatarSkin ? (
                           <img src={(user as any).avatarSkin} alt="avatar" className="w-full h-full object-cover" />
                         ) : (
                           <div className={`w-full h-full bg-gradient-to-br ${user.avatarId===1 ? 'from-purple-500 to-blue-500' : 'from-green-500 to-teal-500'} flex items-center justify-center`}>
                             <User size={32} className="text-white/50" />
                           </div>
                         )}
                      </div>
                      <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                         <Edit3 size={20} className="text-white"/>
                      </div>
                   </div>
                   <div className="flex-1 space-y-2">
                      <div className="bg-slate-900 p-2 rounded-lg border border-white/5">
                         <p className="text-[10px] text-gray-500">Name</p>
                         <div className="flex justify-between items-center">
                            <span className="text-sm text-gray-300 font-bold">{user.name}</span>
                            <button onClick={() => alert("Code sent to email to change username")} className="text-[10px] text-blue-400">CHANGE</button>
                         </div>
                      </div>
                      <div className="bg-slate-900 p-2 rounded-lg border border-white/5">
                         <p className="text-[10px] text-gray-500">Email</p>
                         <span className="text-sm text-gray-500 italic">{user.email}</span>
                      </div>
                   </div>
                </div>
                <div className="bg-slate-900 p-3 rounded-xl border border-white/5">
                   <p className="text-[10px] text-gray-500 mb-2 uppercase tracking-widest font-bold">Avatar Skins</p>
                   <div className="grid grid-cols-5 gap-2">
                     {[...avatarSkins].map((skin, idx) => (
                        <button key={idx} onClick={() => setUser((p: any) => ({...p, avatarSkin: skin.url}))} className={`h-12 rounded-full overflow-hidden border ${ (user as any).avatarSkin === skin.url ? 'border-[#39FF14]' : 'border-white/10'} hover:border-purple-500/40`}>
                          <img src={skin.url} alt={skin.label || 'skin'} className="w-full h-full object-cover" />
                        </button>
                     ))}
                     <button onClick={() => setUser((p: any) => { const { avatarSkin, ...rest } = p; return { ...rest }; })} className="h-12 rounded-full border border-white/10 text-[10px] text-gray-400 hover:border-purple-500/40">
                        DEFAULT
                     </button>
                   </div>
                   <div className="flex items-center space-x-2 mt-3">
                      <input type="text" placeholder="/assets/sprites/my.png" id="custom-avatar-url" className="flex-1 bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-white outline-none" />
                      <button onClick={() => {
                        const input = document.getElementById('custom-avatar-url') as HTMLInputElement;
                        if (input?.value) setUser((p: any) => ({...p, avatarSkin: input.value}));
                      }} className="bg-[#39FF14]/20 text-[#39FF14] text-xs font-bold px-3 rounded border border-[#39FF14]/50 hover:bg-[#39FF14]/30">
                        APPLY
                      </button>
                   </div>
                </div>
             </div>

             {/* Security Section */}
             <div className="space-y-4 pt-4 border-t border-white/5">
                <h3 className="text-xs text-gray-500 uppercase tracking-widest font-bold">Security</h3>
                <div className="bg-slate-900 p-4 rounded-xl border border-white/5">
                   <div className="flex items-center space-x-2 mb-2">
                      <Lock size={16} className="text-red-400"/>
                      <span className="text-sm text-gray-300 font-bold">Financial Password</span>
                   </div>
                   <input type="password" placeholder="******" className="w-full bg-black/40 border border-white/10 rounded p-2 text-white outline-none mb-2" />
                   <button className="w-full py-2 bg-slate-800 text-xs text-white rounded hover:bg-slate-700">UPDATE PASSWORD</button>
                </div>
             </div>

             {/* Wallets Section */}
             <div className="space-y-4 pt-4 border-t border-white/5">
                <h3 className="text-xs text-gray-500 uppercase tracking-widest font-bold">{t.wallets}</h3>
                {WALLET_OPTIONS.map((opt) => {
                  const savedAddress = user.wallets && user.wallets[opt.id];
                  return (
                    <div key={opt.id} className="bg-slate-900 p-4 rounded-xl border border-white/5 hover:border-purple-500/30 transition-colors">
                       <div className="flex items-center space-x-2 mb-3">
                          <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center text-xs font-bold text-gray-400 border border-white/10">{opt.icon}</div>
                          <span className="text-sm text-gray-300 font-bold">{opt.label}</span>
                       </div>
                       {savedAddress ? (
                          <div className="flex items-center justify-between bg-black/40 p-2 rounded border border-green-900/50">
                             <span className="text-xs text-gray-400 truncate w-32">{savedAddress}</span>
                             <button onClick={() => alert("Token sent to email to unlock wallet change")} className="text-[10px] text-purple-400 font-bold flex items-center bg-purple-900/20 px-2 py-1 rounded border border-purple-500/30">
                                <Mail size={10} className="mr-1"/> EDIT
                             </button>
                          </div>
                       ) : (
                          <div className="flex space-x-2">
                             <input type="text" placeholder="Paste address" id={`input-${opt.id}`} className="flex-1 bg-black/40 border border-white/10 rounded p-2 text-white outline-none text-xs" />
                             <button onClick={() => {
                                  const input = document.getElementById(`input-${opt.id}`) as HTMLInputElement;
                                  if(input.value) {
                                    setUser((prev: any) => ({ ...prev, wallets: { ...prev.wallets, [opt.id]: input.value } }));
                                  }
                                }} className="bg-[#39FF14]/20 text-[#39FF14] text-xs font-bold px-3 rounded border border-[#39FF14]/50 hover:bg-[#39FF14]/30">SAVE</button>
                          </div>
                       )}
                    </div>
                  );
                })}
             </div>
          </div>
       );
    }

    return (
      <div className="p-4 space-y-4 animate-fade-in pb-24">
         <h2 className="text-2xl font-bold text-white mb-6">{t.menu}</h2>
         <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setSubTab('team')} className="bg-slate-900 p-4 rounded-xl border border-white/5 flex flex-col items-center hover:border-purple-500/50 transition-colors">
               <Users size={32} className="text-blue-400 mb-2" />
               <span className="text-sm font-bold text-gray-200">{t.team}</span>
            </button>
            <button onClick={() => setSubTab('support')} className="bg-slate-900 p-4 rounded-xl border border-white/5 flex flex-col items-center hover:border-purple-500/50 transition-colors">
               <MessageCircle size={32} className="text-[#39FF14] mb-2" />
               <span className="text-sm font-bold text-gray-200">{t.support}</span>
            </button>
         </div>
         <div className="grid grid-cols-2 gap-3">
            <button onClick={() => setSubTab('languages')} className="bg-slate-900 p-4 rounded-xl border border-white/5 flex flex-col items-center hover:border-purple-500/50 transition-colors">
               <Globe size={32} className="text-pink-400 mb-2" />
               <span className="text-sm font-bold text-gray-200">{t.languages}</span>
            </button>
            <button onClick={() => setSubTab('settings')} className="bg-slate-900 p-4 rounded-xl border border-white/5 flex flex-col items-center hover:border-purple-500/50 transition-colors">
               <Settings size={32} className="text-gray-400 mb-2" />
               <span className="text-sm font-bold text-gray-200">{t.settings}</span>
            </button>
         </div>
         <div className="bg-black/40 p-2 rounded-xl flex space-x-2 border border-white/5 mt-4">
            {['en', 'es', 'pt'].map(l => (
               <button key={l} onClick={() => setLang(l)} className={`flex-1 py-3 rounded-lg text-sm font-bold uppercase transition-all duration-300 relative overflow-hidden ${lang === l ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg' : 'bg-slate-800 text-gray-500 hover:text-white'}`}>
                  {l}
                  {lang === l && <span className="absolute inset-0 bg-white/20 animate-pulse"/>}
               </button>
            ))}
         </div>
         <div className="mt-8 flex justify-center">
            <button onClick={() => { localStorage.removeItem('m4s_user_v13'); window.location.reload(); }} className="text-red-500 text-xs flex items-center space-x-1 hover:underline">
               <LogOut size={12} /> <span>Reset Application Data</span>
            </button>
         </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100 font-sans selection:bg-[#39FF14] selection:text-black overflow-x-hidden">
      <div className="max-w-md mx-auto min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-black shadow-2xl relative border-x border-white/5 flex flex-col">
        <TopBar />
        <main className="flex-1 relative z-10 overflow-hidden">
           {activeTab === 'home' && <HomeScreen />}
           {activeTab === 'arcade' && <ArcadeScreen user={user} setUser={setUser} activeGame={activeGame} setActiveGame={setActiveGame} t={t} />}
           {activeTab === '4bot' && <BotScreen 
             user={user} 
             setUser={setUser} 
             botMode={botMode} 
             setBotMode={setBotMode} 
             botViewStep={botViewStep} 
             setBotViewStep={setBotViewStep}
             botInvestment={botInvestment}
             setBotInvestment={setBotInvestment}
             selectedPlan={selectedPlan}
             setSelectedPlan={setSelectedPlan}
             t={t}
             getActiveBalance={getActiveBalance}
             addNotification={addNotification}
          />}
           {activeTab === 'wallet' && <WalletScreen user={user} t={t} />}
           {activeTab === 'menu' && <MenuScreen />}
        </main>
        <BottomNav />
      </div>
      <style>{`
        .pt-safe-top { padding-top: env(safe-area-inset-top, 20px); }
        .pb-safe-bottom { padding-bottom: env(safe-area-inset-bottom, 20px); }
        @keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fade-in 0.3s ease-out forwards; }
        @keyframes linear-progress { 0% { width: 0%; opacity: 0.5; } 50% { opacity: 1; } 100% { width: 100%; opacity: 0.5; } }
        .animate-linear-progress { animation: linear-progress 2s infinite; }
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        .animate-marquee { animation: marquee 20s linear infinite; }
        @keyframes shimmer { 100% { transform: translateX(100%); } }
        .animate-shimmer { animation: shimmer 2s infinite; }
        @keyframes spin-slow { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 3s linear infinite; }
        .glow-text { text-shadow: 0 0 10px rgba(57,255,20,0.5); }
      `}</style>
    </div>
  );
}
