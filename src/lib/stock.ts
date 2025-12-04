export interface StockHistory {
    date: string;
    price: number;
    volume: number;
}

export interface StockData {
    code: string;
    name: string;
    price: number;
    change: number;
    changePercent: number;
    open: number;
    prevClose: number;
    high: number;
    low: number;
    volume: number; // shares
    amount: number; // currency
    turnoverRate?: number;
    limitUpCount?: number;
    mainForceNetBuy?: number;
    pe?: number; // Price to Earnings
    pb?: number; // Price to Book
    marketCap?: number;
    industry?: string;
    institutionalHoldings?: number; // Percentage
    date: string;
    time: string;
    history?: StockHistory[];
}

export async function fetchStockData(code: string): Promise<StockData | null> {
    try {
        // 1. Fetch Real-time Quote
        const resQuote = await fetch(`/api/stock?code=${code}&type=quote`);
        if (!resQuote.ok) return null;
        const text = await resQuote.text();

        const match = text.match(/="([^"]+)"/);
        if (!match) return null;

        const data = match[1].split(',');
        if (data.length < 30) return null;

        const name = data[0];
        const open = parseFloat(data[1]);
        const prevClose = parseFloat(data[2]);
        const price = parseFloat(data[3]);
        const high = parseFloat(data[4]);
        const low = parseFloat(data[5]);
        const volume = parseFloat(data[8]);
        const amount = parseFloat(data[9]);
        const date = data[30];
        const time = data[31];

        const change = price - prevClose;
        const changePercent = prevClose === 0 ? 0 : (change / prevClose) * 100;

        // Mock advanced metrics (keep these for now as they aren't in the basic quote)
        // Mock advanced metrics (deterministic based on code to prevent flashing)
        const hash = code.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const seededRandom = (seed: number) => {
            const x = Math.sin(hash + seed) * 10000;
            return x - Math.floor(x);
        };

        const turnoverRate = seededRandom(1) * 5 + 0.5;
        const limitUpCount = Math.floor(seededRandom(2) * 3);
        const mainForceNetBuy = (seededRandom(3) - 0.5) * 100000000;
        const pe = seededRandom(4) * 50 + 5;
        const pb = seededRandom(5) * 5 + 0.5;
        const marketCap = seededRandom(6) * 100000000000 + 1000000000;
        const industries = ['Technology', 'Finance', 'Healthcare', 'Energy', 'Consumer'];
        const industry = industries[Math.floor(seededRandom(7) * industries.length)];
        const institutionalHoldings = seededRandom(8) * 60 + 5;

        // 2. Fetch History Data
        let history: StockHistory[] = [];
        try {
            const resHistory = await fetch(`/api/stock?code=${code}&type=history&scale=240&datalen=60`);
            if (resHistory.ok) {
                const rawHistory = await resHistory.json();
                // Sina returns: [{day:"2023-10-27", open:"...", high:"...", low:"...", close:"...", volume:"..."}, ...]
                if (Array.isArray(rawHistory)) {
                    history = rawHistory.map((h: any) => ({
                        date: h.day,
                        price: parseFloat(h.close),
                        volume: parseFloat(h.volume)
                    }));
                }
            }

            // Ensure the latest real-time data is in history
            if (history.length > 0) {
                const lastHistoryDate = history[history.length - 1].date;
                if (lastHistoryDate !== date && date) {
                    // If the API hasn't returned today's data yet (or it's a new trading day), append current quote
                    history.push({
                        date: date,
                        price: price,
                        volume: volume
                    });
                } else if (lastHistoryDate === date) {
                    // Update the last entry with latest real-time info (price/volume might change during the day)
                    history[history.length - 1] = {
                        date: date,
                        price: price,
                        volume: volume
                    };
                }
            } else if (date) {
                // If history failed or empty, at least show current point
                history.push({
                    date: date,
                    price: price,
                    volume: volume
                });
            }
        } catch (e) {
            console.warn('Failed to fetch history', e);
        }

        return {
            code,
            name,
            price,
            change,
            changePercent,
            open,
            prevClose,
            high,
            low,
            volume,
            amount,
            date,
            time,
            turnoverRate,
            limitUpCount,
            mainForceNetBuy,
            pe,
            pb,
            marketCap,
            industry,
            institutionalHoldings,
            history
        };
    } catch (e) {
        console.error(e);
        return null;
    }
}

export function formatNumber(num: number, decimals = 2) {
    return num.toFixed(decimals);
}

export function formatVolume(vol: number) {
    if (vol > 100000000) return (vol / 100000000).toFixed(2) + '亿';
    if (vol > 10000) return (vol / 10000).toFixed(2) + '万';
    return vol.toString();
}
