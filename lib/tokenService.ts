import axios from 'axios';
import { connection } from './solana';
import { PublicKey } from '@solana/web3.js';

export interface TokenData {
  mint: string;
  name: string;
  symbol: string;
  price: number;
  priceChange24h: number;
  volume24h: number;
  marketCap: number;
  isRugPull?: boolean;
  rugProbability?: number; // 0-100 score
  holders?: number;
  liquidity?: number;
}

export interface TrendingToken extends TokenData {
  rank: number;
  momentum: number;
}

// Popular Solana meme tokens for the roulette
const FEATURED_TOKENS = [
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', // BONK
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  'So11111111111111111111111111111111111111112',  // SOL
  '7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs', // ETHER
  '3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh', // WBTC
];

/**
 * Fetch token data from DexScreener API
 */
export async function fetchTokenData(mintAddress: string): Promise<TokenData | null> {
  try {
    const response = await axios.get(`https://api.dexscreener.com/latest/dex/tokens/${mintAddress}`);
    
    if (!response.data.pairs || response.data.pairs.length === 0) {
      return null;
    }

    const pair = response.data.pairs[0]; // Get the first trading pair
    
    // Calculate rug probability based on various factors
    const rugProbability = calculateRugProbability({
      liquidity: pair.liquidity?.usd || 0,
      volume24h: pair.volume?.h24 || 0,
      priceChange: pair.priceChange?.h24 || 0,
      marketCap: pair.fdv || 0,
      age: pair.pairCreatedAt ? Date.now() - new Date(pair.pairCreatedAt).getTime() : 0
    });

    return {
      mint: mintAddress,
      name: pair.baseToken.name || 'Unknown',
      symbol: pair.baseToken.symbol || 'UNK',
      price: parseFloat(pair.priceUsd || '0'),
      priceChange24h: pair.priceChange?.h24 || 0,
      volume24h: pair.volume?.h24 || 0,
      marketCap: pair.fdv || 0,
      liquidity: pair.liquidity?.usd || 0,
      rugProbability,
      isRugPull: rugProbability > 80
    };
  } catch (error) {
    console.error(`Error fetching token data for ${mintAddress}:`, error);
    return null;
  }
}

/**
 * Calculate rug pull probability based on token metrics
 */
function calculateRugProbability(metrics: {
  liquidity: number;
  volume24h: number;
  priceChange: number;
  marketCap: number;
  age: number;
}): number {
  let score = 0;

  // Low liquidity increases rug risk
  if (metrics.liquidity < 10000) score += 30;
  else if (metrics.liquidity < 50000) score += 15;
  else if (metrics.liquidity < 100000) score += 5;

  // Extreme price changes (pump and dump)
  if (Math.abs(metrics.priceChange) > 500) score += 25;
  else if (Math.abs(metrics.priceChange) > 200) score += 15;
  else if (Math.abs(metrics.priceChange) > 100) score += 10;

  // Very low volume
  if (metrics.volume24h < 1000) score += 20;
  else if (metrics.volume24h < 10000) score += 10;

  // Very new tokens (less than 24 hours)
  const hoursOld = metrics.age / (1000 * 60 * 60);
  if (hoursOld < 24) score += 20;
  else if (hoursOld < 72) score += 10;

  // Very small market cap
  if (metrics.marketCap < 100000) score += 15;
  else if (metrics.marketCap < 1000000) score += 5;

  return Math.min(100, Math.max(0, score));
}

/**
 * Fetch trending tokens for roulette
 */
export async function fetchTrendingTokens(): Promise<TrendingToken[]> {
  try {
    const response = await axios.get('https://api.dexscreener.com/latest/dex/search?q=SOL', {
      params: {
        rankBy: 'volume',
        order: 'desc',
        limit: 50
      }
    });

    if (!response.data.pairs) return [];

    const tokens: TrendingToken[] = await Promise.all(
      response.data.pairs
        .slice(0, 20) // Top 20 by volume
        .map(async (pair: any, index: number) => {
          const rugProbability = calculateRugProbability({
            liquidity: pair.liquidity?.usd || 0,
            volume24h: pair.volume?.h24 || 0,
            priceChange: pair.priceChange?.h24 || 0,
            marketCap: pair.fdv || 0,
            age: pair.pairCreatedAt ? Date.now() - new Date(pair.pairCreatedAt).getTime() : 0
          });

          return {
            mint: pair.baseToken.address,
            name: pair.baseToken.name || 'Unknown',
            symbol: pair.baseToken.symbol || 'UNK',
            price: parseFloat(pair.priceUsd || '0'),
            priceChange24h: pair.priceChange?.h24 || 0,
            volume24h: pair.volume?.h24 || 0,
            marketCap: pair.fdv || 0,
            liquidity: pair.liquidity?.usd || 0,
            rugProbability,
            isRugPull: rugProbability > 80,
            rank: index + 1,
            momentum: Math.abs(pair.priceChange?.h24 || 0) + (pair.volume?.h24 || 0) / 1000000
          };
        })
    );

    return tokens.sort((a, b) => b.momentum - a.momentum);
  } catch (error) {
    console.error('Error fetching trending tokens:', error);
    return [];
  }
}

/**
 * Fetch random token for roulette game
 */
export async function getRandomRugCandidate(): Promise<TokenData | null> {
  try {
    const trending = await fetchTrendingTokens();
    
    // Filter for higher risk tokens
    const rugCandidates = trending.filter(token => 
      token.rugProbability && token.rugProbability > 30
    );

    if (rugCandidates.length === 0) {
      // Fallback to any trending token
      return trending[Math.floor(Math.random() * Math.min(10, trending.length))] || null;
    }

    // Weighted selection - higher rug probability = higher chance of selection
    const weights = rugCandidates.map(token => token.rugProbability || 0);
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    
    let random = Math.random() * totalWeight;
    for (let i = 0; i < rugCandidates.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return rugCandidates[i];
      }
    }

    return rugCandidates[0];
  } catch (error) {
    console.error('Error getting random rug candidate:', error);
    return null;
  }
}

/**
 * Get SOL price for conversion
 */
export async function getSolPrice(): Promise<number> {
  try {
    const response = await axios.get('https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd');
    return response.data.solana?.usd || 0;
  } catch (error) {
    console.error('Error fetching SOL price:', error);
    return 0;
  }
}

/**
 * Convert USD amount to SOL
 */
export async function usdToSol(usdAmount: number): Promise<number> {
  const solPrice = await getSolPrice();
  return solPrice > 0 ? usdAmount / solPrice : 0;
}

/**
 * Convert SOL amount to USD
 */
export async function solToUsd(solAmount: number): Promise<number> {
  const solPrice = await getSolPrice();
  return solAmount * solPrice;
}

/**
 * Generate mock historical data for charts
 */
export function generateMockPriceHistory(currentPrice: number, points = 24): { time: number; price: number }[] {
  const data = [];
  const now = Date.now();
  const hourMs = 60 * 60 * 1000;
  
  let price = currentPrice;
  
  for (let i = points; i >= 0; i--) {
    // Add some randomness but keep it somewhat realistic
    const volatility = 0.1; // 10% max change per hour
    const change = (Math.random() - 0.5) * 2 * volatility;
    price = price * (1 + change);
    
    data.push({
      time: now - (i * hourMs),
      price: Math.max(0, price)
    });
  }
  
  return data;
}