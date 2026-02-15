import React, { useState } from 'react';
import { ArrowRightLeft, AlertCircle } from 'lucide-react';

interface WalletScreenProps {
  user: any;
  t: any;
}

const WalletScreen: React.FC<WalletScreenProps> = ({ user, t }) => {
  const [mode, setMode] = useState('deposit');
  const [selectedCrypto, setSelectedCrypto] = useState('USDT (BEP-20)');
  const cryptos = ['USDT (BEP-20)', 'USDT (TRC-20)', 'USDT (Polygon)', 'USDC (Arbitrum)', 'BTC', 'ETH', 'BNB'];

  return (
    <div className="p-4 space-y-6 pb-24 h-full overflow-y-auto animate-fade-in">
       <div className="text-center mb-6">
          <p className="text-gray-400 text-sm">Available Balance</p>
          <h1 className="text-4xl font-black text-white">${user.usdtBalance.toFixed(2)}</h1>
       </div>
       <div className="flex bg-slate-900 p-1 rounded-xl">
          {['deposit', 'withdraw', 'swap'].map(m => (
             <button key={m} onClick={() => setMode(m)} className={`flex-1 py-2 rounded-lg text-xs font-bold uppercase transition-all ${mode === m ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-500 hover:text-white'}`}>{t[m] || m}</button>
          ))}
       </div>
       <div className="bg-slate-900 border border-white/5 rounded-2xl p-6">
          {mode === 'deposit' && (
             <div className="space-y-4 animate-fade-in">
                <h3 className="text-sm font-bold text-white flex items-center"><ArrowRightLeft size={16} className="mr-2 text-[#39FF14]"/> Add Funds</h3>
                <div className="space-y-2"><label className="text-xs text-gray-500">Select Asset</label><select value={selectedCrypto} onChange={(e) => setSelectedCrypto(e.target.value)} className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#39FF14] outline-none">{cryptos.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div className="space-y-2"><label className="text-xs text-gray-500">Amount (Min $5)</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span><input type="number" className="w-full bg-black/50 border border-white/10 rounded-lg p-3 pl-8 text-white font-bold outline-none focus:border-[#39FF14]" placeholder="0.00" /></div></div>
                <div className="flex gap-2">{[10, 50, 100, 500].map(v => <button key={v} className="bg-slate-800 text-[10px] px-3 py-1 rounded text-gray-300 border border-white/5 hover:border-[#39FF14]">${v}</button>)}</div>
                <button className="w-full py-3 bg-[#39FF14] text-black font-bold rounded-xl hover:bg-green-400 transition-colors">CONFIRM DEPOSIT</button>
             </div>
          )}
          {mode === 'withdraw' && (
             <div className="space-y-4 animate-fade-in">
                <div className="bg-red-500/10 border border-red-500/20 p-3 rounded-lg flex items-start space-x-2"><AlertCircle size={16} className="text-red-500 mt-0.5" /><p className="text-[10px] text-red-200">Withdrawal Fee: 5%. Min withdrawal: $10. Only USDT/USDC allowed.</p></div>
                <input type="text" placeholder="Wallet Address" className="w-full bg-black/50 border border-white/10 rounded-lg p-3 text-xs text-white outline-none" />
                <div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span><input type="number" className="w-full bg-black/50 border border-white/10 rounded-lg p-3 pl-8 text-white font-bold outline-none" placeholder="0.00" /></div>
                <button className="w-full py-3 bg-gray-700 text-white font-bold rounded-xl hover:bg-gray-600 transition-colors">REQUEST WITHDRAWAL</button>
             </div>
          )}
          {mode === 'swap' && (
             <div className="space-y-4 animate-fade-in text-center">
                <div className="flex justify-between items-center px-4"><div className="text-center"><p className="text-2xl font-bold text-white">1 <span className="text-xs text-gray-500">USD</span></p></div><ArrowRightLeft className="text-[#39FF14]" /><div className="text-center"><p className="text-2xl font-bold text-white">1000 <span className="text-xs text-gray-500">M4S</span></p></div></div>
                <p className="text-[10px] text-gray-400">Zero Fees (0%)</p>
                <div className="bg-black/30 p-4 rounded-xl space-y-3"><input type="number" placeholder="Amount in USD" className="w-full bg-transparent border-b border-white/10 text-center text-xl text-white outline-none pb-2" /><ArrowRightLeft className="mx-auto text-gray-600" size={16} /><input type="number" placeholder="Amount in M4S" className="w-full bg-transparent border-b border-white/10 text-center text-xl text-[#39FF14] outline-none pb-2" /></div>
                <button className="w-full py-3 bg-[#B026FF] text-white font-bold rounded-xl hover:bg-purple-600 transition-colors">CONVERT NOW</button>
             </div>
          )}
       </div>
    </div>
  );
};

export default WalletScreen;
