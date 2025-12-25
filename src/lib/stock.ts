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
    tags?: string[];
    hot_concepts?: string[];
    // industry is already defined in line 25, but we might want to ensure it's used correctly
}

export async function searchStocks(query: string): Promise<Array<{ code: string, name: string }>> {
    if (!query) return [];
    try {
        const res = await fetch(`/api/stock?type=search&key=${encodeURIComponent(query)}`);
        if (res.ok) {
            const text = await res.text();
            // Sina suggest returns: var suggestdata="data";
            const match = text.match(/=\"([^\"]*)\"/);
            if (!match || !match[1]) return [];

            const rawData = match[1];
            return rawData.split(';')
                .filter(item => item.trim().length > 0)
                .map(item => {
                    const parts = item.split(',');
                    // Format: type,code,name,pinyin,...
                    // e.g. 11,600519,贵州茅台,gzmt,...
                    if (parts.length < 4) return null;

                    let code = parts[1];
                    const name = parts[2];

                    // Infer prefix if missing and looks like 6-digit code
                    if (/^\d{6}$/.test(code)) {
                        if (['5', '6', '9'].includes(code[0])) {
                            code = 'sh' + code;
                        } else if (['0', '1', '3'].includes(code[0])) {
                            code = 'sz' + code;
                        } else if (['4', '8'].includes(code[0])) {
                            code = 'bj' + code;
                        }
                    }

                    // For some cases, the full code might be in a different column or the search result is just different.
                    // But for A-share/ETF main cases, the above works.

                    return { code, name };
                })
                .filter((item): item is { code: string, name: string } => item !== null && /^[a-z]{2}\d{6}$/.test(item.code));
        }
    } catch (e) {
        console.error('Search failed', e);
    }
    return [];
}

export async function fetchStockHistory(code: string): Promise<StockHistory[]> {
    try {
        const resHistory = await fetch(`/api/stock?code=${code}&type=history&scale=240&datalen=60`);
        if (resHistory.ok) {
            const rawHistory = await resHistory.json();
            if (Array.isArray(rawHistory)) {
                return rawHistory.map((h: any) => ({
                    date: h.day,
                    price: parseFloat(h.close),
                    volume: parseFloat(h.volume)
                }));
            }
        }
    } catch (e) {
        console.warn('Failed to fetch history for', code, e);
    }
    return [];
}

export async function fetchQuotesBatch(codes: string[]): Promise<StockData[]> {
    if (codes.length === 0) return [];

    try {
        const resQuote = await fetch(`/api/stock?codes=${codes.join(',')}&type=quote`);
        if (!resQuote.ok) return [];
        const text = await resQuote.text();

        // Response format: var hq_str_sh600519="..."; var hq_str_sz000001="...";
        const lines = text.split(';').filter(line => line.trim().length > 0);
        const results: StockData[] = [];

        for (const line of lines) {
            const match = line.match(/hq_str_([^=]+)="([^"]+)"/);
            if (!match) continue;

            const code = match[1];
            const dataStr = match[2];
            const data = dataStr.split(',');

            if (data.length < 30) continue;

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

            // Mock advanced metrics (deterministic based on code)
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

            results.push({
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
                institutionalHoldings
            });
        }

        return results;
    } catch (e) {
        console.error('Batch fetch error:', e);
        return [];
    }
}

// Keep the original single fetch for backward compatibility if needed, but implemented using batch
export async function fetchStockData(code: string): Promise<StockData | null> {
    const quotes = await fetchQuotesBatch([code]);
    if (quotes.length === 0) return null;

    const quote = quotes[0];
    const history = await fetchStockHistory(code);

    // Merge history with latest quote
    if (history.length > 0) {
        const lastHistoryDate = history[history.length - 1].date;
        if (lastHistoryDate !== quote.date && quote.date) {
            history.push({
                date: quote.date,
                price: quote.price,
                volume: quote.volume
            });
        } else if (lastHistoryDate === quote.date) {
            history[history.length - 1] = {
                date: quote.date,
                price: quote.price,
                volume: quote.volume
            };
        }
    } else if (quote.date) {
        history.push({
            date: quote.date,
            price: quote.price,
            volume: quote.volume
        });
    }

    return { ...quote, history };
}

export function formatNumber(num: number, decimals = 2) {
    return num.toFixed(decimals);
}

export function formatVolume(vol: number) {
    if (vol > 100000000) return (vol / 100000000).toFixed(2) + '亿';
    if (vol > 10000) return (vol / 10000).toFixed(2) + '万';
    return vol.toString();
}
