'use client';

import { useState } from 'react';
import { 
  Skull, 
  Zap, 
  Trophy, 
  Crown,
  Sun,
  Moon,
  Volume2,
  VolumeX,
  Copy,
  ExternalLink,
  Activity
} from 'lucide-react';
import { ConnectWallet, MobileWalletInfo } from '@/components/ConnectWallet';
import DeathPool from '@/components/DeathPool';
import QuickRoulette from '@/components/QuickRoulette';

// Tab configuration
const TABS = [
  { id: 'death-pool', label: 'Death Pool', icon: Skull, color: '#ef4444' },
  { id: 'quick-roulette', label: 'Quick Roulette', icon: Zap, color: '#3b82f6' },
  { id: 'tournaments', label: 'Tournaments', icon: Trophy, color: '#f59e0b' },
  { id: 'leaderboard', label: 'Leaderboard', icon: Crown, color: '#8b5cf6' },
] as const;

type TabId = typeof TABS[number]['id'];

// Mock contract address - replace with actual deployed contract
const CONTRACT_ADDRESS = "7xKRK8G9L2mF3vBnP8wC4A1tXsY9dQ2eR5nM6uH8jV3z";
const PUMP_FUN_URL = "https://pump.fun/coin/7xKRK8G9L2mF3vBnP8wC4A1tXsY9dQ2eR5nM6uH8jV3z";

export default function RugRoulette() {
  const [activeTab, setActiveTab] = useState<TabId>('death-pool');
  const [darkMode, setDarkMode] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const copyCA = async () => {
    try {
      await navigator.clipboard.writeText(CONTRACT_ADDRESS);
      // You could add a toast notification here
    } catch (err) {
      console.error('Failed to copy CA:', err);
    }
  };

  const openPumpFun = () => {
    window.open(PUMP_FUN_URL, '_blank');
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${
      darkMode 
        ? 'bg-slate-950 text-white' 
        : 'bg-gray-50 text-gray-900'
    }`}>
      {/* Header */}
      <header className={`sticky top-0 z-50 backdrop-blur-xl border-b transition-colors ${
        darkMode 
          ? 'bg-slate-950/80 border-slate-800' 
          : 'bg-white/80 border-gray-200'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl shadow-lg flex items-center justify-center">
                <Skull className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight">Rug Roulette</span>
                <span className={`text-xs ${darkMode ? 'text-slate-400' : 'text-gray-500'}`}>
                  Will you survive?
                </span>
              </div>
            </div>

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-3">
              {/* Copy CA Button */}
              <button
                onClick={copyCA}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition-all duration-200 hover:scale-105"
                title="Copy Contract Address"
              >
                <Copy className="w-4 h-4" />
                <span>Copy CA</span>
              </button>
              
              {/* PumpFun Button */}
              <button
                onClick={openPumpFun}
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-sm transition-all duration-200 hover:scale-105"
                title="Open on PumpFun"
              >
                <ExternalLink className="w-4 h-4" />
                <span>PumpFun</span>
              </button>

              {/* Settings */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-800/50 border border-slate-700">
                <button
                  onClick={() => setDarkMode(!darkMode)}
                  className={`p-2 rounded-lg transition-colors ${
                    darkMode 
                      ? 'bg-slate-700 text-yellow-400' 
                      : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                  }`}
                  title="Toggle Dark Mode"
                >
                  {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>

                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`p-2 rounded-lg transition-colors ${
                    soundEnabled
                      ? 'bg-slate-700 text-emerald-400'
                      : 'bg-slate-700 text-slate-400 hover:text-slate-300'
                  }`}
                  title="Toggle Sound"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>

              {/* Wallet Connection */}
              <ConnectWallet />
            </div>

            {/* Mobile Wallet Connection */}
            <div className="md:hidden">
              <ConnectWallet />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12">
        {/* Mobile Wallet Info */}
        <MobileWalletInfo />

        {/* Mobile Action Buttons */}
        <div className="md:hidden grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={copyCA}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm transition-all duration-200"
          >
            <Copy className="w-4 h-4" />
            <span>Copy CA</span>
          </button>
          <button
            onClick={openPumpFun}
            className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-sm transition-all duration-200"
          >
            <ExternalLink className="w-4 h-4" />
            <span>PumpFun</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="mb-8">
          <div className={`flex flex-wrap gap-2 p-1 rounded-xl transition-colors ${
            darkMode ? 'bg-slate-800/50' : 'bg-gray-100'
          }`}>
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 sm:flex-initial flex flex-col sm:flex-row items-center gap-1 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 rounded-lg font-semibold text-xs sm:text-sm transition-all ${
                    activeTab === tab.id
                      ? darkMode 
                        ? 'bg-slate-700 text-white shadow-md' 
                        : 'bg-white text-gray-900 shadow-md'
                      : darkMode
                        ? 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                        : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  <Icon 
                    className="w-4 h-4" 
                    style={{ color: activeTab === tab.id ? tab.color : undefined }} 
                  />
                  <span className="text-center">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className={`rounded-3xl border p-6 sm:p-8 transition-colors ${
          darkMode 
            ? 'bg-slate-900/50 border-slate-800' 
            : 'bg-white border-gray-200'
        }`}>
          {activeTab === 'death-pool' && <DeathPool />}
          {activeTab === 'quick-roulette' && <QuickRoulette />}
          {activeTab === 'tournaments' && <TournamentsPlaceholder />}
          {activeTab === 'leaderboard' && <LeaderboardPlaceholder />}
        </div>

        {/* Live Activity Feed */}
        <div className={`mt-8 rounded-2xl border p-6 transition-colors ${
          darkMode 
            ? 'bg-slate-900/50 border-slate-800' 
            : 'bg-white border-gray-200'
        }`}>
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-blue-500" />
            Live Activity
          </h3>
          <div className="space-y-3">
            <ActivityItem 
              action="joined Death Pool"
              user="8ZqJ...kL9m"
              amount="2.5 SOL"
              time="30s ago"
              darkMode={darkMode}
            />
            <ActivityItem 
              action="won Quick Roulette"
              user="9aBc...nP3x"
              amount="15.0 SOL"
              time="1m ago"
              type="win"
              darkMode={darkMode}
            />
            <ActivityItem 
              action="survived Death Pool"
              user="7XyZ...qR5t"
              amount="45.2 SOL"
              time="3m ago"
              type="win"
              darkMode={darkMode}
            />
          </div>
        </div>

        {/* How It Works */}
        <div className={`mt-8 rounded-2xl border p-6 transition-colors ${
          darkMode 
            ? 'bg-slate-900/50 border-slate-800' 
            : 'bg-white border-gray-200'
        }`}>
          <h3 className="text-xl font-bold mb-4">How It Works</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className={`p-4 rounded-xl transition-colors ${
              darkMode ? 'bg-slate-800/50' : 'bg-gray-50'
            }`}>
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center mb-3">
                <span className="font-bold text-emerald-400">1</span>
              </div>
              <h4 className="font-semibold mb-1">Connect Wallet</h4>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>
                Connect your Phantom or Solflare wallet
              </p>
            </div>
            <div className={`p-4 rounded-xl transition-colors ${
              darkMode ? 'bg-slate-800/50' : 'bg-gray-50'
            }`}>
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center mb-3">
                <span className="font-bold text-blue-400">2</span>
              </div>
              <h4 className="font-semibold mb-1">Place Real Bets</h4>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>
                Stake real SOL in death pools or quick spins
              </p>
            </div>
            <div className={`p-4 rounded-xl transition-colors ${
              darkMode ? 'bg-slate-800/50' : 'bg-gray-50'
            }`}>
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center mb-3">
                <span className="font-bold text-purple-400">3</span>
              </div>
              <h4 className="font-semibold mb-1">Win Big</h4>
              <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-gray-600'}`}>
                Survive the chaos and claim your winnings
              </p>
            </div>
          </div>
        </div>

        {/* Disclaimer */}
        <div className={`mt-8 p-4 rounded-xl border transition-colors ${
          darkMode 
            ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-200' 
            : 'bg-yellow-50 border-yellow-200 text-yellow-800'
        }`}>
          <p className="text-sm text-center">
            <strong>Warning:</strong> This is experimental DeFi software. Only gamble what you can afford to lose. 
            All transactions are final and irreversible.
          </p>
        </div>
      </main>
    </div>
  );
}

// Placeholder components for unimplemented tabs
function TournamentsPlaceholder() {
  return (
    <div className="text-center py-16">
      <Trophy className="w-16 h-16 mx-auto mb-4 text-yellow-500 opacity-50" />
      <h3 className="text-xl font-semibold mb-2">Tournaments Coming Soon</h3>
      <p className="text-slate-400">
        Compete in scheduled tournaments for bigger prizes and bragging rights.
      </p>
    </div>
  );
}

function LeaderboardPlaceholder() {
  return (
    <div className="text-center py-16">
      <Crown className="w-16 h-16 mx-auto mb-4 text-purple-500 opacity-50" />
      <h3 className="text-xl font-semibold mb-2">Leaderboard Coming Soon</h3>
      <p className="text-slate-400">
        See the biggest winners and most successful players.
      </p>
    </div>
  );
}

function ActivityItem({ 
  action, 
  user, 
  amount, 
  time, 
  type = 'normal',
  darkMode = true 
}: {
  action: string;
  user: string;
  amount: string;
  time: string;
  type?: 'normal' | 'win';
  darkMode?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between p-3 rounded-lg transition-colors ${
      darkMode ? 'bg-slate-800/30' : 'bg-gray-50'
    }`}>
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full ${
          type === 'win' ? 'bg-emerald-400' : 'bg-blue-400'
        }`} />
        <div>
          <span className="font-mono text-sm text-blue-400">{user}</span>
          <span className={`ml-2 text-sm ${darkMode ? 'text-slate-300' : 'text-gray-700'}`}>
            {action}
          </span>
        </div>
      </div>
      <div className="text-right">
        <div className={`font-mono text-sm ${
          type === 'win' ? 'text-emerald-400' : 'text-slate-300'
        }`}>
          {amount}
        </div>
        <div className={`text-xs ${darkMode ? 'text-slate-500' : 'text-gray-500'}`}>
          {time}
        </div>
      </div>
    </div>
  );
}