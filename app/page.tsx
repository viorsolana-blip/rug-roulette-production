"use client";

import { useState, useEffect, useCallback } from "react";
import { useWallet } from '@solana/wallet-adapter-react';
import {
  Users,
  TrendingUp,
  AlertTriangle,
  Sparkles,
  Zap,
  Trophy,
  Wallet,
  Clock,
  Skull,
  Info,
  Volume2,
  VolumeX,
  Timer,
  Crown,
  Shield,
  ChevronDown,
  ChevronUp,
  Activity,
  Target,
  Copy,
  ExternalLink,
  Sun,
  Moon
} from "lucide-react";

// Import components
import { ConnectWallet, MobileWalletInfo } from "../components/ConnectWallet";
import DeathPool from "../components/DeathPool";
import QuickRoulette from "../components/QuickRoulette";
import { getWalletBalance, formatAddress } from '@/lib/solana';

// Badge system interface

interface Badge {
  id: string;
  name: string;
  icon: string;
  description: string;
  color: string;
}

const BADGES: Badge[] = [
  { id: 'survivor', name: 'Survivor', icon: 'Shield', description: 'Won a rug roulette', color: '#22c55e' },
  { id: 'veteran', name: 'Veteran', icon: 'Target', description: '10+ games played', color: '#3b82f6' },
  { id: 'whale', name: 'Whale', icon: 'TrendingUp', description: 'Staked 100+ SOL', color: '#8b5cf6' },
  { id: 'lucky', name: 'Lucky', icon: 'Sparkles', description: 'Won 3 in a row', color: '#10b981' },
  { id: 'diamond', name: 'Diamond Hands', icon: 'Crown', description: 'Survived 5 rugs', color: '#06b6d4' },
];

// Tab configuration
const TABS = [
  { id: 'death-pool', label: 'Death Pool', icon: Skull, color: '#ef4444' },
  { id: 'quick-roulette', label: 'Quick Roulette', icon: Zap, color: '#3b82f6' },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy, color: '#f59e0b' },
  { id: 'leaderboard', label: 'Leaderboard', icon: Crown, color: '#8b5cf6' },
] as const;

type TabId = typeof TABS[number]['id'];

export default function RugRoulette() {
  const { publicKey, connected } = useWallet();
  const [balance, setBalance] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [userStats, setUserStats] = useState({
    gamesPlayed: 0,
    gamesWon: 0,
    totalStaked: 0,
    totalWon: 0,
    badges: [] as string[]
  });
  const [activeTab, setActiveTab] = useState<TabId>('death-pool');
  const [darkMode, setDarkMode] = useState(true);
  
  // Contract address and social links
  const contractAddress = "7xKRK8G9L2mF3vBnP8wC4A1tXsY9dQ2eR5nM6uH8jV3z";
  const pumpFunUrl = "https://pump.fun/coin/7xKRK8G9L2mF3vBnP8wC4A1tXsY9dQ2eR5nM6uH8jV3z";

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
      } else {
        setBalance(0);
      }
    }

    fetchBalance();
    const interval = setInterval(fetchBalance, 10000); // Update every 10 seconds
    return () => clearInterval(interval);
  }, [publicKey, connected]);

  // Load user stats from localStorage
  useEffect(() => {
    if (connected && publicKey) {
      const savedStats = localStorage.getItem(`userStats_${publicKey.toString()}`);
      if (savedStats) {
        setUserStats(JSON.parse(savedStats));
      }
    }
  }, [connected, publicKey]);

  const copyCA = async () => {
    try {
      await navigator.clipboard.writeText(contractAddress);
      // Could add a toast notification here
    } catch (err) {
      console.error('Failed to copy CA:', err);
    }
  };

  const openPumpFun = () => {
    window.open(pumpFunUrl, '_blank');
  };

  // Helper function to render badge icons
  const renderBadgeIcon = (iconName: string) => {
    const iconProps = { className: "w-5 h-5" };
    
    switch (iconName) {
      case 'Shield':
        return <Shield {...iconProps} />;
      case 'Target':
        return <Target {...iconProps} />;
      case 'TrendingUp':
        return <TrendingUp {...iconProps} />;
      case 'Sparkles':
        return <Sparkles {...iconProps} />;
      case 'Crown':
        return <Crown {...iconProps} />;
      default:
        return <Trophy {...iconProps} />;
    }
  };

  return (
    <div className={`min-h-screen bg-background text-foreground overflow-x-hidden ${darkMode ? 'dark' : ''}`}>
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <img
                src="/rug-logo.svg"
                alt="Rug Roulette"
                className="w-10 h-10 rounded-xl shadow-lg shadow-red-500/20"
              />
              <div className="flex flex-col">
                <span className="font-hyperbole text-xl tracking-wide text-foreground">Rug Roulette</span>
                <span className="text-[10px] text-muted-foreground font-bambino -mt-1">Will you survive?</span>
              </div>
            </div>

            {/* Balance & Controls */}
            <div className="flex items-center gap-2">
              {/* Copy CA Button */}
              <button
                onClick={copyCA}
                className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bambino font-semibold text-sm transition-all duration-200"
                title="Copy Contract Address"
              >
                <Copy className="w-4 h-4" />
                <span>Copy CA</span>
              </button>
              
              {/* PumpFun Button */}
              <button
                onClick={openPumpFun}
                className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bambino font-semibold text-sm transition-all duration-200"
                title="Open on PumpFun"
              >
                <ExternalLink className="w-4 h-4" />
                <span>PumpFun</span>
              </button>

              {/* Dark Mode Toggle */}
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-xl bg-muted hover:bg-secondary border border-border transition-colors"
                title="Toggle Dark Mode"
              >
                {darkMode ? (
                  <Sun className="w-4 h-4 text-primary" />
                ) : (
                  <Moon className="w-4 h-4 text-primary" />
                )}
              </button>

              {/* Sound Toggle */}
              <button
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="p-2 rounded-xl bg-muted hover:bg-secondary border border-border transition-colors"
                title="Toggle Sound"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-primary" />
                ) : (
                  <VolumeX className="w-4 h-4 text-muted-foreground" />
                )}
              </button>

              {/* Balance - only show when connected */}
              {connected && (
                <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-card border border-border">
                  <Wallet className="w-4 h-4 text-primary" />
                  <span className="font-mono text-sm">{balance.toFixed(4)}</span>
                  <span className="text-xs text-muted-foreground">SOL</span>
                </div>
              )}

              {/* Wallet Connection */}
              <ConnectWallet />
            </div>
          </div>
        </div>
      </header>

      <main className="pt-24 pb-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Mobile Wallet Info */}
        <MobileWalletInfo />

        {/* Mobile Action Buttons */}
        <div className="sm:hidden grid grid-cols-2 gap-2 mb-6">
          <button
            onClick={copyCA}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-green-500 hover:bg-green-600 text-white font-bambino font-semibold text-sm transition-all duration-200"
          >
            <Copy className="w-4 h-4" />
            <span>Copy CA</span>
          </button>
          <button
            onClick={openPumpFun}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-bambino font-semibold text-sm transition-all duration-200"
          >
            <ExternalLink className="w-4 h-4" />
            <span>PumpFun</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="mb-8">
          <div className="flex flex-wrap gap-2 p-1 bg-muted rounded-xl">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 sm:flex-initial flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-lg font-bambino font-semibold text-xs sm:text-sm transition-all ${
                    activeTab === tab.id
                      ? 'bg-card text-foreground shadow-md'
                      : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                  }`}
                >
                  <Icon className="w-4 h-4" style={{ color: activeTab === tab.id ? tab.color : undefined }} />
                  <span className="text-center">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column - User Stats & Badges */}
          <div className="lg:col-span-3 space-y-4">
            {/* User Stats */}
            <div className="rug-card rounded-2xl p-5">
              <h3 className="font-hyperbole text-lg mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Your Stats
              </h3>
              <div className="space-y-3">
                <StatRow label="Games Played" value={userStats.gamesPlayed.toString()} />
                <StatRow label="Games Won" value={userStats.gamesWon.toString()} positive />
                <StatRow label="Win Rate" value={`${Math.round((userStats.gamesWon / userStats.gamesPlayed) * 100)}%`} highlight />
                <StatRow label="Total Staked" value={`${userStats.totalStaked.toFixed(1)} SOL`} />
                <StatRow label="Total Won" value={`${userStats.totalWon.toFixed(1)} SOL`} positive />
              </div>
            </div>

            {/* Badges */}
            <div className="rug-card rounded-2xl p-5">
              <h3 className="font-hyperbole text-lg mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-accent" />
                Badges
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {BADGES.slice(0, 4).map((badge) => {
                  const hasBadge = userStats.badges.includes(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`p-3 rounded-xl border transition-all ${
                        hasBadge
                          ? 'bg-secondary/50 border-primary/30'
                          : 'bg-muted border-border opacity-50'
                      }`}
                      title={badge.description}
                    >
                      <div className="mb-1">{renderBadgeIcon(badge.icon)}</div>
                      <div className="text-xs font-bambino">{badge.name}</div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

          {/* Center Column - Dynamic Content */}
          <div className="lg:col-span-6">
            {activeTab === 'death-pool' && <DeathPool />}
            {activeTab === 'quick-roulette' && <QuickRoulette />}
            {activeTab === 'tournaments' && <TournamentPlaceholder />}
            {activeTab === 'leaderboard' && <LeaderboardPlaceholder />}
          </div>

          {/* Right Column - User Stats & Badges */}
          <div className="lg:col-span-3 space-y-4">
            {/* User Stats */}
            <div className="rug-card rounded-2xl p-5">
              <h3 className="font-hyperbole text-lg mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Your Stats
              </h3>
              {connected ? (
                <div className="space-y-3">
                  <StatRow label="Games Played" value={userStats.gamesPlayed.toString()} />
                  <StatRow label="Games Won" value={userStats.gamesWon.toString()} positive />
                  <StatRow label="Win Rate" value={`${userStats.gamesPlayed > 0 ? Math.round((userStats.gamesWon / userStats.gamesPlayed) * 100) : 0}%`} highlight />
                  <StatRow label="Total Staked" value={`${userStats.totalStaked.toFixed(1)} SOL`} />
                  <StatRow label="Total Won" value={`${userStats.totalWon.toFixed(1)} SOL`} positive />
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-4">
                  <Wallet className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Connect wallet to view stats</p>
                </div>
              )}
            </div>

            {/* Badges */}
            <div className="rug-card rounded-2xl p-5">
              <h3 className="font-hyperbole text-lg mb-4 flex items-center gap-2">
                <Trophy className="w-4 h-4 text-accent" />
                Badges
              </h3>
              {connected ? (
                <div className="grid grid-cols-2 gap-2">
                  {BADGES.slice(0, 4).map((badge) => {
                    const hasBadge = userStats.badges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        className={`p-3 rounded-xl border transition-all ${
                          hasBadge
                            ? 'bg-secondary/50 border-primary/30'
                            : 'bg-muted border-border opacity-50'
                        }`}
                        title={badge.description}
                      >
                        <div className="mb-1">{renderBadgeIcon(badge.icon)}</div>
                        <div className="text-xs font-bambino">{badge.name}</div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-4">
                  <Trophy className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>Connect wallet to earn badges</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}

// Placeholder components for future features
function TournamentPlaceholder() {
  return (
    <div className="text-center py-16">
      <Trophy className="w-16 h-16 mx-auto mb-4 text-yellow-500 opacity-50" />
      <h2 className="text-2xl font-bold text-foreground mb-2">Tournaments Coming Soon</h2>
      <p className="text-muted-foreground">Compete against other degens for massive prizes</p>
    </div>
  );
}

function LeaderboardPlaceholder() {
  return (
    <div className="text-center py-16">
      <Crown className="w-16 h-16 mx-auto mb-4 text-purple-500 opacity-50" />
      <h2 className="text-2xl font-bold text-foreground mb-2">Leaderboard Coming Soon</h2>
      <p className="text-muted-foreground">See who survives the most rugs</p>
    </div>
  );
}

function StatRow({ label, value, positive, negative, highlight }: { 
  label: string; 
  value: string; 
  positive?: boolean;
  negative?: boolean;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-gray-500">{label}</span>
      <span className={`font-mono text-sm ${
        positive ? 'text-green-400' : 
        negative ? 'text-red-400' : 
        highlight ? 'text-yellow-400' : 
        'text-white'
      }`}>
        {value}
      </span>
    </div>
  );
}