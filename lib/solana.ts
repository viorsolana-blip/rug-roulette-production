import { 
  Connection, 
  PublicKey, 
  Transaction, 
  SystemProgram, 
  LAMPORTS_PER_SOL,
  Commitment
} from '@solana/web3.js';
import { WalletContextState } from '@solana/wallet-adapter-react';

// Rug Roulette treasury wallet - replace with actual address
export const TREASURY_WALLET = new PublicKey('7xKRK8G9L2mF3vBnP8wC4A1tXsY9dQ2eR5nM6uH8jV3z');

// Game constants
export const MIN_STAKE = 0.01; // 0.01 SOL minimum
export const MAX_STAKE = 100; // 100 SOL maximum
export const HOUSE_EDGE = 0.02; // 2% house edge

// RPC endpoint (use environment variable in production)
const RPC_ENDPOINT = process.env.NEXT_PUBLIC_RPC_URL || 'https://api.mainnet-beta.solana.com';

// Create connection with commitment level for faster updates
export const connection = new Connection(RPC_ENDPOINT, 'confirmed' as Commitment);

/**
 * Get SOL balance for a wallet
 */
export async function getWalletBalance(publicKey: PublicKey): Promise<number> {
  try {
    const balance = await connection.getBalance(publicKey);
    return balance / LAMPORTS_PER_SOL;
  } catch (error) {
    console.error('Error fetching wallet balance:', error);
    return 0;
  }
}

/**
 * Send SOL from one wallet to another
 */
export async function sendSolTransaction(
  wallet: WalletContextState,
  recipientAddress: string,
  amountSol: number
): Promise<string | null> {
  if (!wallet.publicKey || !wallet.sendTransaction) {
    throw new Error('Wallet not connected');
  }

  try {
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: new PublicKey(recipientAddress),
        lamports: Math.floor(amountSol * LAMPORTS_PER_SOL),
      })
    );

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash();
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = wallet.publicKey;

    // Send transaction
    const signature = await wallet.sendTransaction(transaction, connection);

    // Wait for confirmation
    await connection.confirmTransaction(signature, 'confirmed');

    return signature;
  } catch (error) {
    console.error('Transaction failed:', error);
    return null;
  }
}

/**
 * Create a pool entry transaction (stake SOL to join death pool)
 */
export async function joinDeathPool(
  wallet: WalletContextState,
  stakeAmount: number
): Promise<string | null> {
  return await sendSolTransaction(wallet, TREASURY_WALLET.toString(), stakeAmount);
}

/**
 * Process roulette bet transaction
 */
export async function placeBet(
  wallet: WalletContextState,
  betAmount: number,
  multiplier: number
): Promise<{ signature: string | null; won: boolean; winAmount?: number }> {
  if (!wallet.publicKey) {
    throw new Error('Wallet not connected');
  }

  // Calculate win probability based on multiplier and house edge
  const baseProbability = (1 / multiplier) * (1 - HOUSE_EDGE);
  const won = Math.random() < baseProbability;

  // Always send the bet amount to the house
  const signature = await sendSolTransaction(wallet, TREASURY_WALLET.toString(), betAmount);

  if (won && signature) {
    // For demo purposes, we'll simulate winning by returning the amount
    // In a real implementation, the house would send back the winnings
    const winAmount = betAmount * multiplier;
    return { signature, won: true, winAmount };
  }

  return { signature, won: false };
}

/**
 * Validate transaction signature
 */
export async function validateTransaction(signature: string): Promise<boolean> {
  try {
    const result = await connection.getSignatureStatus(signature);
    return result.value !== null && result.value.err === null;
  } catch (error) {
    console.error('Error validating transaction:', error);
    return false;
  }
}

/**
 * Format SOL amount for display
 */
export function formatSol(lamports: number): string {
  return (lamports / LAMPORTS_PER_SOL).toFixed(4);
}

/**
 * Format wallet address for display
 */
export function formatAddress(address: string, length = 4): string {
  if (address.length <= length * 2) return address;
  return `${address.slice(0, length)}...${address.slice(-length)}`;
}