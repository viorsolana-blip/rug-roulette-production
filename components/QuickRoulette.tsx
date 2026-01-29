'use client';

import { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { 
  Zap, 
  TrendingUp, 
  TrendingDown,
  ExternalLink,
  RotateCcw,
  DollarSign
} from 'lucide-react';
import { placeBet, getWalletBalance } from '@/lib/solana';
import { TokenData, getRandomRugCandidate, generateMockPriceHistory } from '@/lib/tokenService';

const BET_OPTIONS = [
  { multiplier: 2, label: "2x", color: "#10b981", probability: 48, description: "Safe bet" },
  { multiplier: 5, label: "5x", color: "#3b82f6", probability: 19, description: "Moderate risk" },
  { multiplier: 10, label: "10x", color: "#8b5cf6", probability: 9, description: "High risk" },
  { multiplier: 50, label: "50x", color: "#ef4444", probability: 1.8, description: "Extremely risky" },
];

interface SpinResult {
  won: boolean;
  amount: number;
  multiplier: number;
  token?: TokenData;
  rugPulled: boolean;
}

export default function QuickRoulette() {
  const { publicKey, connected } = useWallet();
  const wallet = useWallet();
  
  const [betAmount, setBetAmount] = useState(0.01);
  const [selectedMultiplier, setSelectedMultiplier] = useState<number | null>(null);
  const [balance, setBalance] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastResult, setLastResult] = useState<SpinResult | null>(null);
  const [featuredToken, setFeaturedToken] = useState<TokenData | null>(null);
  const [recentSpins, setRecentSpins] = useState<SpinResult[]>([]);

  // Fetch wallet balance
  useEffect(() => {
    async function fetchBalance() {
      if (publicKey && connected) {
        try {
          const bal = await getWalletBalance(publicKey);
          setBalance(bal);
        } catch (error) {
          console.error('Error fetching balance:', error);
        }
      }
    }

    fetchBalance();
    const interval = setInterval(fetchBalance, 10000);
    return () => clearInterval(interval);
  }, [publicKey, connected]);

  // Fetch random token for featured rug
  useEffect(() => {
    async function fetchToken() {
      try {
        const token = await getRandomRugCandidate();
        setFeaturedToken(token);
      } catch (error) {
        console.error('Error fetching token:', error);
      }
    }

    fetchToken();
    const interval = setInterval(fetchToken, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const spin = async () => {
    if (!connected || !publicKey || !selectedMultiplier || isSpinning) return;
    
    if (betAmount > balance || betAmount < 0.001) return;

    setIsSpinning(true);

    try {
      // Place the bet on-chain
      const result = await placeBet(wallet, betAmount, selectedMultiplier);
      
      // Determine if it's a rug pull (for UX, independent of actual win)
      const rugPulled = Math.random() < 0.3; // 30% chance of rug pull animation
      
      const spinResult: SpinResult = {
        won: result.won,
        amount: result.won ? (result.winAmount || 0) - betAmount : -betAmount,
        multiplier: selectedMultiplier,
        token: rugPulled ? featuredToken || undefined : undefined,
        rugPulled
      };

      // Simulate spinning delay
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      setLastResult(spinResult);
      setRecentSpins(prev => [spinResult, ...prev.slice(0, 9)]); // Keep last 10 spins

      // Update balance
      if (result.signature) {
        // Wait a bit for transaction to settle then refresh balance
        setTimeout(async () => {
          const newBalance = await getWalletBalance(publicKey);
          setBalance(newBalance);
        }, 2000);
      }

    } catch (error) {
      console.error('Spin failed:', error);
      alert('Spin failed. Please try again.');
    } finally {
      setIsSpinning(false);
    }
  };

  const canSpin = connected && !isSpinning && selectedMultiplier !== null && 
                  betAmount >= 0.001 && betAmount <= balance;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Zap className="w-8 h-8 text-blue-500" />
          <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-500 to-purple-500 bg-clip-text text-transparent">
            Quick Roulette
          </h2>
          <Zap className="w-8 h-8 text-blue-500" />
        </div>
        <p className="text-slate-400">
          Fast-paced betting on real Solana tokens. Will your pick moon or get rugged?
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Betting Interface */}
        <div className="lg:col-span-2 space-y-6">
          {/* Featured Token */}
          {featuredToken && (
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Featured Rug Candidate
              </h3>
              
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gradient-to-br from-red-500 to-orange-500 rounded-full" />
                    <div>
                      <h4 className="font-semibold text-white">{featuredToken.name}</h4>
                      <p className="text-sm text-slate-400">${featuredToken.symbol}</p>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-4">
                    <span className="text-lg font-mono text-emerald-400">
                      ${featuredToken.price.toFixed(6)}
                    </span>
                    <span className={`text-sm font-semibold ${
                      featuredToken.priceChange24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}>
                      {featuredToken.priceChange24h >= 0 ? '+' : ''}{featuredToken.priceChange24h.toFixed(1)}%
                    </span>
                  </div>
                </div>
                
                <div className="text-right">
                  <div className="mb-2">
                    <span className="text-xs text-slate-400">Rug Risk</span>
                    <div className={`text-lg font-bold ${
                      (featuredToken.rugProbability || 0) > 70 ? 'text-red-400' : 
                      (featuredToken.rugProbability || 0) > 40 ? 'text-yellow-400' : 'text-emerald-400'
                    }`}>
                      {featuredToken.rugProbability?.toFixed(0) || 0}%
                    </div>
                  </div>
                  {featuredToken.marketCap && (
                    <div className="text-xs text-slate-400">
                      MC: ${(featuredToken.marketCap / 1000000).toFixed(1)}M
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Betting Options */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {BET_OPTIONS.map((option) => (
              <button
                key={option.multiplier}
                onClick={() => setSelectedMultiplier(option.multiplier)}
                disabled={isSpinning}
                className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                  selectedMultiplier === option.multiplier
                    ? 'border-opacity-100 shadow-lg scale-105'
                    : 'border-opacity-30 hover:border-opacity-60'
                } disabled:opacity-50`}
                style={{ 
                  borderColor: option.color,
                  backgroundColor: selectedMultiplier === option.multiplier 
                    ? `${option.color}20` 
                    : 'transparent'
                }}
              >
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: option.color }}>
                    {option.label}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{option.probability}% chance</div>
                  <div className="text-xs text-slate-500">{option.description}</div>
                </div>
              </button>
            ))}
          </div>

          {/* Bet Amount */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-lg font-semibold mb-4 text-white">Bet Amount</h3>
            
            <div className="relative">
              <input
                type="number"
                step="0.001"
                value={betAmount}
                onChange={(e) => setBetAmount(Math.max(0.001, Math.min(balance, Number(e.target.value))))}
                className="w-full bg-slate-900 border border-slate-600 rounded-xl px-4 py-3 text-center font-mono text-xl focus:outline-none focus:border-blue-500 transition-colors text-white"
                disabled={isSpinning}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">SOL</span>
            </div>

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => setBetAmount(Math.min(0.01, balance))}
                disabled={isSpinning}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 text-slate-300"
              >
                0.01
              </button>
              <button
                onClick={() => setBetAmount(Math.min(0.1, balance))}
                disabled={isSpinning}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 text-slate-300"
              >
                0.1
              </button>
              <button
                onClick={() => setBetAmount(Math.min(1, balance))}
                disabled={isSpinning}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 text-slate-300"
              >
                1.0
              </button>
              <button
                onClick={() => setBetAmount(balance)}
                disabled={isSpinning}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 text-slate-300"
              >
                MAX
              </button>
            </div>
          </div>

          {/* Spin Button */}
          <button
            onClick={spin}
            disabled={!canSpin}
            className={`w-full py-6 rounded-2xl font-bold text-xl transition-all duration-300 ${
              !connected
                ? 'bg-slate-700 cursor-not-allowed text-slate-400'
                : !canSpin
                ? 'bg-red-500/20 cursor-not-allowed text-red-400'
                : isSpinning
                ? 'bg-blue-500/20 cursor-not-allowed text-blue-400'
                : 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-400 hover:to-purple-400 text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40 hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            {!connected
              ? 'CONNECT WALLET'
              : isSpinning
              ? (
                <div className="flex items-center justify-center gap-3">
                  <RotateCcw className="w-6 h-6 animate-spin" />
                  SPINNING...
                </div>
              )
              : selectedMultiplier === null
              ? 'SELECT MULTIPLIER'
              : `SPIN FOR ${betAmount} SOL`}
          </button>

          {/* Last Result */}
          {lastResult && (
            <div className={`p-6 rounded-2xl border-2 text-center ${
              lastResult.won 
                ? 'bg-emerald-500/10 border-emerald-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <h3 className={`text-xl font-bold mb-2 ${
                lastResult.won ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {lastResult.rugPulled 
                  ? lastResult.won ? 'SURVIVED THE RUG!' : 'RUGGED!'
                  : lastResult.won ? 'YOU WON!' : 'BETTER LUCK NEXT TIME'
                }
              </h3>
              
              {lastResult.token && (
                <p className="text-sm text-slate-400 mb-2">
                  Token: {lastResult.token.name} ({lastResult.token.symbol})
                </p>
              )}
              
              <p className={`text-2xl font-bold ${
                lastResult.won ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {lastResult.amount >= 0 ? '+' : ''}{lastResult.amount.toFixed(4)} SOL
              </p>
              
              <p className="text-sm text-slate-400 mt-2">
                {lastResult.multiplier}x multiplier
              </p>
            </div>
          )}
        </div>

        {/* Right Column - Stats & Recent Spins */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-lg font-semibold mb-4 text-white">Your Stats</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Balance</span>
                <span className="font-mono text-emerald-400">{balance.toFixed(4)} SOL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Spins Today</span>
                <span className="text-white">{recentSpins.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Wins</span>
                <span className="text-emerald-400">{recentSpins.filter(s => s.won).length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-slate-400">Win Rate</span>
                <span className="text-white">
                  {recentSpins.length > 0 ? Math.round((recentSpins.filter(s => s.won).length / recentSpins.length) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>

          {/* Recent Spins */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-lg font-semibold mb-4 text-white">Recent Spins</h3>
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {recentSpins.length === 0 ? (
                <div className="text-center text-slate-500 py-4">
                  <RotateCcw className="w-6 h-6 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No spins yet</p>
                </div>
              ) : (
                recentSpins.map((spin, index) => (
                  <div 
                    key={index}
                    className={`p-3 rounded-lg border ${
                      spin.won 
                        ? 'bg-emerald-500/10 border-emerald-500/20' 
                        : 'bg-red-500/10 border-red-500/20'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <div>
                        <span className={`font-mono text-sm ${
                          spin.won ? 'text-emerald-400' : 'text-red-400'
                        }`}>
                          {spin.amount >= 0 ? '+' : ''}{spin.amount.toFixed(4)} SOL
                        </span>
                        <div className="text-xs text-slate-400">
                          {spin.multiplier}x • {spin.rugPulled ? 'Rug Event' : 'Normal'}
                        </div>
                      </div>
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        spin.won ? 'bg-emerald-500' : 'bg-red-500'
                      }`}>
                        {spin.won ? (
                          <TrendingUp className="w-4 h-4 text-white" />
                        ) : (
                          <TrendingDown className="w-4 h-4 text-white" />
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-lg font-semibold mb-3 text-white">How It Works</h3>
            <div className="space-y-2 text-sm text-slate-300">
              <p>• Choose your risk level (2x to 50x multiplier)</p>
              <p>• Bet real SOL on the outcome</p>
              <p>• Higher multipliers = lower win chance</p>
              <p>• Random rug events add extra chaos</p>
              <p className="text-xs text-slate-400 mt-3">
                All bets are processed on-chain
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}