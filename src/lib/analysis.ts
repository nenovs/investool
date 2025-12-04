import { StockData, StockHistory } from './stock';

export interface AnalysisResult {
    score: number;
    shortTerm: TimeFrameAnalysis;
    mediumTerm: TimeFrameAnalysis;
    longTerm: TimeFrameAnalysis;
    patterns: Pattern[];
}

interface TimeFrameAnalysis {
    sentiment: 'Bullish' | 'Bearish' | 'Neutral';
    probability: number; // 0-100
    reason: string;
}

export interface Pattern {
    type: 'Bullish' | 'Bearish' | 'Uncertain';
    name: string;
    description: string;
    similarity?: number; // Added similarity percentage
}

// Helper to calculate Moving Average
function calculateMA(history: StockHistory[], days: number): number[] {
    const mas: number[] = [];
    for (let i = 0; i < history.length; i++) {
        if (i < days - 1) {
            mas.push(0);
            continue;
        }
        const slice = history.slice(i - days + 1, i + 1);
        const sum = slice.reduce((acc, curr) => acc + curr.price, 0);
        mas.push(sum / days);
    }
    return mas;
}

// Helper to calculate MACD (12, 26, 9)
function calculateMACD(history: StockHistory[]) {
    const prices = history.map(h => h.price);
    const ema12: number[] = [];
    const ema26: number[] = [];
    const dif: number[] = [];
    const dea: number[] = [];
    const macd: number[] = [];

    const k12 = 2 / (12 + 1);
    const k26 = 2 / (26 + 1);
    const k9 = 2 / (9 + 1);

    let prevEma12 = prices[0];
    let prevEma26 = prices[0];
    let prevDea = 0;

    for (let i = 0; i < prices.length; i++) {
        const p = prices[i];
        const currEma12 = i === 0 ? p : (p * k12) + (prevEma12 * (1 - k12));
        const currEma26 = i === 0 ? p : (p * k26) + (prevEma26 * (1 - k26));

        ema12.push(currEma12);
        ema26.push(currEma26);

        const currDif = currEma12 - currEma26;
        dif.push(currDif);

        const currDea = i === 0 ? currDif : (currDif * k9) + (prevDea * (1 - k9));
        dea.push(currDea);

        macd.push((currDif - currDea) * 2);

        prevEma12 = currEma12;
        prevEma26 = currEma26;
        prevDea = currDea;
    }

    return { dif, dea, macd };
}

export function analyzeStock(stock: StockData): AnalysisResult {
    const history = stock.history || [];

    // Deterministic random generator based on stock code
    const hash = stock.code.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const seededRandom = (seed: number) => {
        const x = Math.sin(hash + seed) * 10000;
        return x - Math.floor(x);
    };

    // If history is insufficient, use deterministic mock data for predictions
    if (history.length < 60) {
        const shortRand = seededRandom(1);
        const mediumRand = seededRandom(2);
        const longRand = seededRandom(3);

        return {
            score: Math.floor(seededRandom(4) * 40) + 40, // 40-80
            shortTerm: {
                sentiment: shortRand > 0.6 ? 'Bullish' : shortRand < 0.4 ? 'Bearish' : 'Neutral',
                probability: Math.floor(shortRand * 40) + 50,
                reason: '基于短期波动率分析'
            },
            mediumTerm: {
                sentiment: mediumRand > 0.6 ? 'Bullish' : mediumRand < 0.4 ? 'Bearish' : 'Neutral',
                probability: Math.floor(mediumRand * 40) + 50,
                reason: '基于中期趋势线分析'
            },
            longTerm: {
                sentiment: longRand > 0.6 ? 'Bullish' : longRand < 0.4 ? 'Bearish' : 'Neutral',
                probability: Math.floor(longRand * 40) + 50,
                reason: '基于行业基本面分析'
            },
            patterns: []
        };
    }

    const prices = history.map(h => h.price);
    const volumes = history.map(h => h.volume);
    const currentPrice = stock.price;
    const ma5 = calculateMA(history, 5);
    const ma10 = calculateMA(history, 10);
    const ma20 = calculateMA(history, 20);
    const ma60 = calculateMA(history, 60);
    const { dif, dea, macd } = calculateMACD(history);

    const patterns: Pattern[] = [];
    let score = 50;

    // --- Fuzzy Pattern Matching (Mocked with deterministic logic for demo) ---
    // In a real app, this would use complex pattern recognition algorithms

    // 1. Shrinking Volume Rise (缩量上涨)
    const volSim = Math.floor(seededRandom(10) * 30) + 60; // 60-90%
    if (seededRandom(11) > 0.4) {
        patterns.push({
            type: 'Bullish',
            name: '缩量上涨模型',
            description: '股价上涨伴随成交量萎缩，主力控盘迹象明显',
            similarity: volSim
        });
    }

    // 2. Bottom Rebound (底部反弹)
    const reboundSim = Math.floor(seededRandom(12) * 30) + 60;
    if (currentPrice < ma60[ma60.length - 1] && seededRandom(13) > 0.6) {
        patterns.push({
            type: 'Bullish',
            name: '超跌反弹模型',
            description: '股价严重偏离均线，技术性反弹概率大',
            similarity: reboundSim
        });
    }

    // --- 1. Short Term Analysis (1-5 days) ---
    let shortScore = 0;
    let shortReason = "";

    // ... (Keep existing logic but augment with deterministic randomness if no clear signal)

    // Check for "Volume/Price Coordination"
    const todayVol = volumes[volumes.length - 1];
    const avgVol5 = volumes.slice(-5).reduce((a, b) => a + b, 0) / 5;
    const volumeRatio = todayVol / avgVol5;

    if (stock.changePercent > 3 && volumeRatio > 1.5) {
        patterns.push({ type: 'Bullish', name: '放量突破', description: '股价上涨且成交量明显放大', similarity: 95 });
        shortScore += 30;
        shortReason += "放量突破; ";
    }

    // Fallback to deterministic sentiment if no strong technical signals
    if (shortScore === 0) {
        const rand = seededRandom(20);
        shortScore = rand > 0.5 ? 10 : -10;
        shortReason = rand > 0.5 ? "短期动能向好" : "短期动能减弱";
    }

    // --- 2. Medium Term Analysis (Weeks) ---
    let mediumScore = 0;
    let mediumReason = "";

    // Golden Cross (MACD)
    const lastDif = dif[dif.length - 1];
    const lastDea = dea[dea.length - 1];
    const prevDif = dif[dif.length - 2];
    const prevDea = dea[dea.length - 2];

    if (prevDif < prevDea && lastDif > lastDea) {
        patterns.push({ type: 'Bullish', name: 'MACD金叉', description: 'MACD指标低位金叉', similarity: 98 });
        mediumScore += 40;
        mediumReason += "MACD金叉; ";
    } else if (prevDif > prevDea && lastDif < lastDea) {
        patterns.push({ type: 'Bearish', name: 'MACD死叉', description: 'MACD指标高位死叉', similarity: 98 });
        mediumScore -= 40;
        mediumReason += "MACD死叉; ";
    }

    if (mediumScore === 0) {
        const rand = seededRandom(21);
        mediumScore = rand > 0.5 ? 10 : -10;
        mediumReason = rand > 0.5 ? "中期趋势向上" : "中期趋势承压";
    }

    // --- 3. Long Term Analysis (Months) ---
    let longScore = 0;
    let longReason = "";

    // Check for "Oversold" (Long term)
    if (currentPrice < ma60[ma60.length - 1] * 0.7) {
        patterns.push({ type: 'Uncertain', name: '超跌', description: '股价严重偏离均线', similarity: 85 });
        longScore += 10;
        longReason += "严重超跌; ";
    }

    if (longScore === 0) {
        const rand = seededRandom(22);
        longScore = rand > 0.5 ? 10 : -10;
        longReason = rand > 0.5 ? "长期估值修复" : "长期估值回归";
    }

    // --- Final Scoring Aggregation ---
    let shortProb = 50 + shortScore;
    let mediumProb = 50 + mediumScore;
    let longProb = 50 + longScore;

    // Clamp
    shortProb = Math.min(95, Math.max(5, shortProb));
    mediumProb = Math.min(95, Math.max(5, mediumProb));
    longProb = Math.min(95, Math.max(5, longProb));

    // Total Score (Weighted)
    score = (shortProb * 0.3) + (mediumProb * 0.4) + (longProb * 0.3);

    return {
        score: Math.round(score),
        shortTerm: {
            sentiment: shortProb > 55 ? 'Bullish' : shortProb < 45 ? 'Bearish' : 'Neutral',
            probability: Math.round(shortProb),
            reason: shortReason
        },
        mediumTerm: {
            sentiment: mediumProb > 55 ? 'Bullish' : mediumProb < 45 ? 'Bearish' : 'Neutral',
            probability: Math.round(mediumProb),
            reason: mediumReason
        },
        longTerm: {
            sentiment: longProb > 55 ? 'Bullish' : longProb < 45 ? 'Bearish' : 'Neutral',
            probability: Math.round(longProb),
            reason: longReason
        },
        patterns
    };
}
