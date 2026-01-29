'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useEffect, useState } from 'react';
import { getWalletBalance, formatAddress } from '@/lib/solana';
import { Wallet, LogOut } from 'lucide-react';

export function ConnectWallet() {
  const { publicKey, connected, disconnect } = useWallet();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchBalance() {
      if (publicKey && connected) {
        setLoading(true);
        try {
          const bal = await getWalletBalance(publicKey);
          setBalance(bal);
        } catch (error) {
          console.error('Error fetching balance:', error);
        }
        setLoading(false);
      } else {
        setBalance(null);
      }
    }

    fetchBalance();
  }, [publicKey, connected]);

  if (!connected) {
    return (
      <div className="flex items-center gap-3">
        <WalletMultiButton className="!bg-gradient-to-r !from-purple-500 !to-blue-500 hover:!from-purple-400 hover:!to-blue-400 !border-none !rounded-xl !font-semibold !text-white !px-6 !py-2 !text-sm transition-all duration-200 hover:!scale-[1.02]" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {/* Balance Display */}
      <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900/50 border border-slate-700">
        <Wallet className="w-4 h-4 text-emerald-400" />
        <div className="flex flex-col">
          <span className="font-mono text-sm text-white">
            {loading ? '...' : balance?.toFixed(4) ?? '0.0000'}
          </span>
          <span className="text-xs text-slate-400">SOL</span>
        </div>
      </div>

      {/* Wallet Address */}
      <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
        <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
        <span className="font-mono text-sm text-emerald-400">
          {formatAddress(publicKey?.toString() || '')}
        </span>
      </div>

      {/* Disconnect Button */}
      <button
        onClick={disconnect}
        className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 transition-colors text-red-400 hover:text-red-300"
        title="Disconnect Wallet"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}

export function MobileWalletInfo() {
  const { publicKey, connected } = useWallet();
  const [balance, setBalance] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchBalance() {
      if (publicKey && connected) {
        setLoading(true);
        try {
          const bal = await getWalletBalance(publicKey);
          setBalance(bal);
        } catch (error) {
          console.error('Error fetching balance:', error);
        }
        setLoading(false);
      } else {
        setBalance(null);
      }
    }

    fetchBalance();
  }, [publicKey, connected]);

  if (!connected) return null;

  return (
    <div className="md:hidden mb-6">
      <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-900/50 border border-slate-700">
        <span className="text-sm text-slate-400">Wallet Balance</span>
        <div className="flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-400" />
          <span className="font-mono text-white">
            {loading ? '...' : balance?.toFixed(4) ?? '0.0000'} SOL
          </span>
        </div>
      </div>
    </div>
  );
}