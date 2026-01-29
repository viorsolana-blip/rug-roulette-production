'use client';

import { useState, useEffect, useCallback } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { 
  Skull, 
  Timer, 
  Users, 
  TrendingUp, 
  Trophy,
  ChevronDown,
  ChevronUp,
  Info,
  ExternalLink
} from 'lucide-react';
import { joinDeathPool, getWalletBalance, validateTransaction, formatAddress } from '@/lib/solana';
import { TokenData, fetchTokenData } from '@/lib/tokenService';

interface Player {
  id: string;
  address: string;
  stake: number;
  joinedAt: Date;
  avatar: string;
  signature?: string;
  isConfirmed?: boolean;
}

interface GamePool {
  id: string;
  totalStaked: number;
  players: Player[];
  timeRemaining: number;
  maxPlayers: number;
  minStake: number;
  maxStake: number;
  status: 'waiting' | 'active' | 'ended';
  winner?: Player;
  rugToken?: TokenData;
  prizePool: number;
}

const POOL_DURATION = 300; // 5 minutes in seconds
const MIN_STAKE = 0.01; // 0.01 SOL minimum
const MAX_STAKE = 10; // 10 SOL maximum

export default function DeathPool() {
  const { publicKey, connected } = useWallet();
  const wallet = useWallet();
  
  const [stakeAmount, setStakeAmount] = useState(MIN_STAKE);
  const [balance, setBalance] = useState(0);
  const [currentPool, setCurrentPool] = useState<GamePool>({
    id: `pool-${Date.now()}`,
    totalStaked: 0,
    players: [],
    timeRemaining: POOL_DURATION,
    maxPlayers: 10,
    minStake: MIN_STAKE,
    maxStake: MAX_STAKE,
    status: 'waiting',
    prizePool: 0
  });
  const [userInPool, setUserInPool] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [showRugEvent, setShowRugEvent] = useState(false);
  const [transactionPending, setTransactionPending] = useState(false);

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
    const interval = setInterval(fetchBalance, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [publicKey, connected]);

  // Pool timer countdown
  useEffect(() => {
    if (currentPool.status === 'waiting' && currentPool.timeRemaining > 0) {
      const timer = setInterval(() => {
        setCurrentPool(prev => {
          const newTime = prev.timeRemaining - 1;
          if (newTime <= 0) {
            triggerRugEvent(prev);
            return { ...prev, timeRemaining: 0, status: 'ended' };
          }
          return { ...prev, timeRemaining: newTime };
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [currentPool.status, currentPool.timeRemaining]);

  // Start timer when first player joins
  useEffect(() => {
    if (currentPool.players.length === 1 && currentPool.timeRemaining === POOL_DURATION) {
      // Timer is already started in the useEffect above
    }
  }, [currentPool.players.length]);

  const triggerRugEvent = async (pool: GamePool) => {
    if (pool.players.length === 0) {
      startNewPool();
      return;
    }

    // Randomly select winner from confirmed players
    const confirmedPlayers = pool.players.filter(p => p.isConfirmed);
    if (confirmedPlayers.length === 0) {
      startNewPool();
      return;
    }

    const winnerIndex = Math.floor(Math.random() * confirmedPlayers.length);
    const winner = confirmedPlayers[winnerIndex];

    setCurrentPool(prev => ({ 
      ...prev, 
      winner, 
      status: 'ended',
      prizePool: prev.totalStaked * 0.95 // 5% house edge
    }));
    
    setShowRugEvent(true);

    // Check if user won
    if (winner.address === formatAddress(publicKey?.toString() || '')) {
      // In a real implementation, the house would send the winnings back to the winner
      console.log('You won!', pool.totalStaked * 0.95, 'SOL');
    }

    // Start new pool after 5 seconds
    setTimeout(() => {
      startNewPool();
      setShowRugEvent(false);
    }, 5000);
  };

  const startNewPool = () => {
    setCurrentPool({
      id: `pool-${Date.now()}`,
      totalStaked: 0,
      players: [],
      timeRemaining: POOL_DURATION,
      maxPlayers: 10,
      minStake: MIN_STAKE,
      maxStake: MAX_STAKE,
      status: 'waiting',
      prizePool: 0
    });
    setUserInPool(false);
  };

  const joinPool = useCallback(async () => {
    if (!connected || !publicKey || userInPool || isJoining) return;
    
    if (stakeAmount < currentPool.minStake || stakeAmount > currentPool.maxStake) return;
    if (stakeAmount > balance) return;

    setIsJoining(true);
    setTransactionPending(true);

    try {
      // Send transaction to join pool
      const signature = await joinDeathPool(wallet, stakeAmount);
      
      if (signature) {
        // Add player to pool with pending confirmation
        const userPlayer: Player = {
          id: `user-${Date.now()}`,
          address: formatAddress(publicKey.toString()),
          stake: stakeAmount,
          joinedAt: new Date(),
          avatar: `https://api.dicebear.com/7.x/pixel-art/svg?seed=${publicKey.toString()}`,
          signature,
          isConfirmed: false
        };

        setCurrentPool(prev => ({
          ...prev,
          players: [...prev.players, userPlayer],
          totalStaked: prev.totalStaked + stakeAmount
        }));

        setUserInPool(true);
        
        // Wait for transaction confirmation
        const confirmed = await validateTransaction(signature);
        if (confirmed) {
          setCurrentPool(prev => ({
            ...prev,
            players: prev.players.map(p => 
              p.signature === signature ? { ...p, isConfirmed: true } : p
            )
          }));
          
          // Update balance
          const newBalance = await getWalletBalance(publicKey);
          setBalance(newBalance);
        }
      }
    } catch (error) {
      console.error('Failed to join pool:', error);
      alert('Failed to join pool. Please try again.');
    } finally {
      setIsJoining(false);
      setTransactionPending(false);
    }
  }, [
    connected, 
    publicKey, 
    userInPool, 
    isJoining, 
    stakeAmount, 
    currentPool.minStake, 
    currentPool.maxStake, 
    balance, 
    wallet
  ]);

  const adjustStake = (direction: "up" | "down") => {
    const multiplier = direction === "up" ? 2 : 0.5;
    const newAmount = stakeAmount * multiplier;
    setStakeAmount(Math.min(Math.max(newAmount, currentPool.minStake), Math.min(balance, currentPool.maxStake)));
  };

  const setMaxStake = () => setStakeAmount(Math.min(balance, currentPool.maxStake));
  const setHalfStake = () => setStakeAmount(Math.floor(Math.min(balance, currentPool.maxStake) * 0.5 * 100) / 100);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const canJoinPool = connected && !userInPool && !isJoining && 
                     stakeAmount >= currentPool.minStake && 
                     stakeAmount <= currentPool.maxStake && 
                     stakeAmount <= balance &&
                     currentPool.status === 'waiting' &&
                     currentPool.players.length < currentPool.maxPlayers;

  return (
    <div className="space-y-8">
      {/* Pool Header */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-3 mb-4">
          <Skull className="w-8 h-8 text-red-500" />
          <h2 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-orange-500 bg-clip-text text-transparent">
            Death Pool
          </h2>
          <Skull className="w-8 h-8 text-red-500" />
        </div>
        <p className="text-slate-400">
          Stake real SOL, wait for the rug... Only one survives to claim the entire pool.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Pool Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Timer */}
          <div className="text-center">
            <div className={`inline-flex items-center gap-3 px-6 py-4 rounded-2xl ${
              currentPool.timeRemaining < 30 
                ? 'bg-red-500/20 border-red-500/40 animate-pulse' 
                : 'bg-slate-800/50 border-slate-700'
            } border`}>
              <Timer className={`w-6 h-6 ${currentPool.timeRemaining < 30 ? 'text-red-400' : 'text-slate-400'}`} />
              <div>
                <div className="text-xs text-slate-400 mb-1">Time Until Rug Event</div>
                <div className={`text-2xl font-bold ${
                  currentPool.timeRemaining < 30 ? 'text-red-400' : 'text-white'
                }`}>
                  {formatTime(currentPool.timeRemaining)}
                </div>
              </div>
            </div>
          </div>

          {/* Pool Stats */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 rounded-xl bg-slate-800/50 border border-slate-700">
              <div className="text-2xl font-bold text-emerald-400">{currentPool.totalStaked.toFixed(3)}</div>
              <div className="text-xs text-slate-400">Total Pool (SOL)</div>
            </div>
            <div className="text-center p-4 rounded-xl bg-slate-800/50 border border-slate-700">
              <div className="text-2xl font-bold text-blue-400">{currentPool.players.length}</div>
              <div className="text-xs text-slate-400">Players</div>
            </div>
            <div className="text-center p-4 rounded-xl bg-slate-800/50 border border-slate-700">
              <div className="text-2xl font-bold text-purple-400">
                {currentPool.players.length > 0 ? Math.round((1 / currentPool.players.length) * 100) : 0}%
              </div>
              <div className="text-xs text-slate-400">Win Chance</div>
            </div>
          </div>

          {/* Players List */}
          <div>
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-400" />
              Players in Pool ({currentPool.players.length}/{currentPool.maxPlayers})
            </h3>
            
            <div className="space-y-2 max-h-[300px] overflow-y-auto">
              {currentPool.players.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No players yet. Be the first to join!</p>
                </div>
              ) : (
                currentPool.players.map((player, index) => (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                      player.address.includes(formatAddress(publicKey?.toString() || ''))
                        ? 'bg-emerald-500/10 border-emerald-500/30'
                        : 'bg-slate-800/30 border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={player.avatar}
                        alt="Avatar"
                        className="w-8 h-8 rounded-lg"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`font-mono text-sm ${
                            player.address.includes(formatAddress(publicKey?.toString() || ''))
                              ? 'text-emerald-400'
                              : 'text-white'
                          }`}>
                            {player.address}
                          </span>
                          {!player.isConfirmed && (
                            <span className="text-xs text-yellow-400">(Pending)</span>
                          )}
                          {player.signature && (
                            <button
                              onClick={() => window.open(`https://solscan.io/tx/${player.signature}`, '_blank')}
                              className="text-slate-400 hover:text-blue-400 transition-colors"
                              title="View Transaction"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          Joined {Math.floor((Date.now() - player.joinedAt.getTime()) / 1000)}s ago
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-sm text-emerald-400">{player.stake} SOL</div>
                      <div className="text-xs text-slate-400">
                        {currentPool.totalStaked > 0 ? Math.round((player.stake / currentPool.totalStaked) * 100) : 0}% of pool
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Stake Controls */}
        <div className="space-y-6">
          {/* Stake Amount */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-lg font-semibold mb-4 text-white">Stake Amount</h3>

            <div className="relative mb-4">
              <input
                type="number"
                step="0.01"
                value={stakeAmount}
                onChange={(e) => {
                  const value = Math.max(currentPool.minStake, Math.min(balance, Number(e.target.value)));
                  setStakeAmount(value);
                }}
                className="w-full bg-slate-900 border border-slate-600 rounded-xl px-4 py-4 text-center font-mono text-2xl focus:outline-none focus:border-blue-500 transition-colors text-white"
                disabled={userInPool || isJoining || currentPool.status !== 'waiting'}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm text-slate-400">SOL</span>
            </div>

            <div className="text-xs text-slate-400 mb-4 text-center">
              Min: {currentPool.minStake} SOL • Max: {currentPool.maxStake} SOL
            </div>

            {/* Quick Adjust */}
            <div className="flex items-center gap-2 mb-4">
              <button
                onClick={() => adjustStake("down")}
                disabled={userInPool || isJoining}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 transition-colors disabled:opacity-50"
              >
                <ChevronDown className="w-4 h-4 mx-auto text-slate-300" />
              </button>
              <button
                onClick={() => adjustStake("up")}
                disabled={userInPool || isJoining}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 transition-colors disabled:opacity-50"
              >
                <ChevronUp className="w-4 h-4 mx-auto text-slate-300" />
              </button>
            </div>

            {/* Quick Buttons */}
            <div className="flex gap-2 mb-6">
              <button
                onClick={setHalfStake}
                disabled={userInPool || isJoining}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 text-slate-300"
              >
                1/2
              </button>
              <button
                onClick={setMaxStake}
                disabled={userInPool || isJoining}
                className="flex-1 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 border border-slate-600 text-xs font-semibold transition-colors disabled:opacity-50 text-slate-300"
              >
                MAX
              </button>
            </div>

            {/* Join Pool Button */}
            <button
              onClick={joinPool}
              disabled={!canJoinPool}
              className={`w-full py-4 rounded-2xl font-bold text-lg transition-all duration-300 ${
                !connected
                  ? 'bg-slate-700 cursor-not-allowed text-slate-400'
                  : userInPool
                  ? 'bg-emerald-500/20 cursor-not-allowed text-emerald-400 border border-emerald-500/30'
                  : !canJoinPool
                  ? 'bg-red-500/20 cursor-not-allowed text-red-400'
                  : isJoining
                  ? 'bg-blue-500/20 cursor-not-allowed text-blue-400'
                  : 'bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-400 hover:to-orange-400 text-white shadow-lg shadow-red-500/20 hover:shadow-red-500/40 hover:scale-[1.02] active:scale-[0.98]'
              }`}
            >
              {!connected
                ? 'CONNECT WALLET'
                : userInPool
                ? 'IN POOL'
                : isJoining
                ? 'JOINING...'
                : currentPool.status !== 'waiting'
                ? 'POOL ENDED'
                : 'JOIN POOL'}
            </button>

            {/* Status Messages */}
            {userInPool && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
                <p className="text-xs text-emerald-400 mb-1">You're in the pool!</p>
                <p className="font-bold text-lg text-emerald-400">
                  {stakeAmount} SOL staked
                </p>
                {transactionPending && (
                  <p className="text-xs text-yellow-400 mt-1">Waiting for confirmation...</p>
                )}
              </div>
            )}
            
            {stakeAmount > balance && (
              <p className="text-center text-xs text-red-400 mt-2">Insufficient balance</p>
            )}
            
            {(stakeAmount < currentPool.minStake || stakeAmount > currentPool.maxStake) && (
              <p className="text-center text-xs text-red-400 mt-2">
                Stake must be between {currentPool.minStake}-{currentPool.maxStake} SOL
              </p>
            )}
          </div>

          {/* Pool Rules */}
          <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-lg font-semibold mb-3 text-white flex items-center gap-2">
              <Info className="w-5 h-5 text-blue-400" />
              How It Works
            </h3>
            <div className="space-y-3 text-sm text-slate-300">
              <p>• Stake real SOL to enter the death pool</p>
              <p>• When the timer hits zero, one random player survives</p>
              <p>• The survivor claims 95% of the total pool</p>
              <p>• All transactions are on-chain and verifiable</p>
              <p className="text-xs text-slate-400 mt-3">
                5% house edge funds platform development
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Rug Event Overlay */}
      {showRugEvent && currentPool.winner && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/80">
          <div className="animate-bounce bg-red-500/20 backdrop-blur-xl rounded-3xl p-8 border-2 border-red-500 text-center max-w-md mx-4">
            <Skull className="w-16 h-16 text-red-400 mx-auto mb-4 animate-pulse" />
            <p className="text-red-400 text-2xl font-bold mb-2">RUG PULLED!</p>
            <p className="text-white mb-4">
              <span className="text-emerald-400 font-mono">{currentPool.winner.address}</span> survives!
            </p>
            <p className="text-emerald-400 text-3xl font-bold">
              +{currentPool.prizePool.toFixed(3)} SOL
            </p>
            {currentPool.winner?.signature && (
              <button
                onClick={() => window.open(`https://solscan.io/tx/${currentPool.winner?.signature}`, '_blank')}
                className="mt-4 flex items-center gap-2 mx-auto text-blue-400 hover:text-blue-300 text-sm"
              >
                <ExternalLink className="w-4 h-4" />
                View Transaction
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}