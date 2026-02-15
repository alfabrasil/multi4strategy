import { Cpu, RefreshCw, Activity, ArrowRightLeft } from 'lucide-react';

// --- Constantes Visuais & Cores ---
export const NEON_GREEN = "#39FF14";
export const NEON_PURPLE = "#B026FF";
export const NEON_RED = "#FF0033";

// --- Dados Mockados ---
export const CRYPTO_RATES = [
  { symbol: 'BTC', price: 64230.50, change: +1.2 },
  { symbol: 'ETH', price: 3450.20, change: -0.5 },
  { symbol: 'SOL', price: 145.80, change: +3.4 },
  { symbol: 'BNB', price: 590.10, change: +0.2 },
  { symbol: 'MATIC', price: 0.85, change: -1.1 },
];

export const STRATEGIES = [
  { id: 1, name: 'Mining Hash', icon: Cpu, color: 'text-blue-400', bg: 'bg-blue-400', risk: 'Low', proj: '0.3% - 0.5%' },
  { id: 2, name: 'Point Farming', icon: RefreshCw, color: 'text-green-400', bg: 'bg-green-400', risk: 'Med', proj: '0.4% - 0.7%' },
  { id: 3, name: 'Triangular Arb', icon: Activity, color: 'text-purple-400', bg: 'bg-purple-400', risk: 'Med-High', proj: '0.6% - 0.9%' },
  { id: 4, name: 'Smart Arb', icon: ArrowRightLeft, color: 'text-pink-400', bg: 'bg-pink-400', risk: 'High', proj: '0.8% - 1.2%' },
];

export const ARCADE_GAMES = [
  { id: 1, name: 'Pac-Crypto', time: 120, reward: 1000, color: 'bg-yellow-500', description: 'Eat tokens, avoid FUD & SEC!' },
  { id: 2, name: 'Bubble Fall', time: 120, reward: 500, color: 'bg-blue-500', description: 'Match crypto bubbles!' },
  { id: 3, name: 'Candy Crypto', time: 60, reward: 400, color: 'bg-pink-500', description: 'Swap and match tokens!' },
  { id: 4, name: '2D Platformer', time: 120, reward: 1000, color: 'bg-green-500', description: 'Jump to the moon!' },
];

export const WALLET_OPTIONS = [
  { id: 'usdt_bep20', label: 'USDT (BEP-20)', icon: 'T' },
  { id: 'usdt_polygon', label: 'USDT (Polygon)', icon: 'P' },
  { id: 'usdt_trc20', label: 'USDT (TRC-20)', icon: 'T' },
  { id: 'usdt_arbitrum', label: 'USDT (Arbitrum)', icon: 'A' },
  { id: 'usdc_arbitrum', label: 'USDC (Arbitrum)', icon: 'C' },
];

export const PLANS = [
  { id: 'low', label: '30 Days', roi: '10%', daily: 0.33, color: 'bg-blue-600' },
  { id: 'med', label: '180 Days', roi: '15%', daily: 0.50, color: 'bg-purple-600' },
  { id: 'high', label: '360 Days', roi: '25%', daily: 0.83, color: 'bg-[#39FF14] text-black' },
];

export const DEFAULT_USER = {
  name: 'Investor',
  email: 'investor@m4s.io',
  avatarId: 1,
  isRegistered: false,
  deposited: 100.00,
  teamEarnings: 0.00,
  usdtBalance: 100.00,
  demoBalance: 10000.00,
  m4sBalance: 12500,
  arcadeCredits: 4,
  maxCredits: 4,
  isActive: false,
  strategyAllocations: [0, 0, 0, 0], 
  wallets: {} as Record<string, string>,
  hasFinancialPass: false,
  lastLogin: new Date().toISOString(),
  botStartTime: null as number | null, 
  activePlanId: 'low', 
  lockedAmount: 0,
  accumulatedProfit: 0,
  currentTrades: [] as any[], // Guarda os trades do ciclo atual
  pnlHistory: [] as any[], // Histórico de PnL global
  lastProfit: 0, // Adicionado para evitar erro de TS
};
