import React from 'react';

interface PnLHistoryProps {
  history: any[];
}

const PnLHistory: React.FC<PnLHistoryProps> = ({ history }) => {
  if (!history || history.length === 0) return null;

  return (
    <div className="bg-slate-900/50 rounded-xl border border-white/10 p-4 animate-fade-in mt-4">
       <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 flex items-center justify-between">
          <span>Profit & Loss History</span>
          <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/30">15m Updates</span>
       </h4>
       <div className="space-y-2 max-h-32 overflow-y-auto pr-1 custom-scrollbar">
          {history.map((pnl, idx) => (
             <div key={idx} className="flex justify-between items-center text-xs border-b border-white/5 pb-1 last:border-0">
                <span className="text-gray-500 font-mono text-[10px]">{pnl.time}</span>
                <span className="text-gray-300 text-[10px]">{pnl.type || 'Rebalance'}</span>
                <span className="text-[#39FF14] font-bold font-mono">{pnl.profit}</span>
             </div>
          ))}
       </div>
    </div>
  );
};

export default PnLHistory;
