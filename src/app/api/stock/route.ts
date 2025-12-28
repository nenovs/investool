import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const codes = searchParams.get('codes');
    const type = searchParams.get('type') || 'quote';

    try {
        if (type === 'history') {
            if (!code) return NextResponse.json({ error: 'Single code required for history' }, { status: 400 });

            // 1. Try Fetching from DB (stock_history_t1)
            try {
                const datalen = parseInt(searchParams.get('datalen') || '60');

                const { data: dbHistory, error } = await supabaseAdmin
                    .from('stock_history_t1')
                    .select('date, price, volume')
                    .eq('stock_code', code)
                    .order('date', { ascending: false }) // Get NEWEST first
                    .limit(datalen);

                if (!error && dbHistory && dbHistory.length > 5) {
                    // Sort back to Old -> New for charts
                    dbHistory.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());

                    const formatted = dbHistory.map((h: any) => ({
                        day: h.date,
                        close: h.price,
                        volume: h.volume
                    }));

                    return NextResponse.json(formatted);
                }
            } catch (e) {
                console.warn('DB History fetch failed, falling back to API', e);
            }

            const scale = searchParams.get('scale') || '240';
            const datalen = searchParams.get('datalen') || '60';
            const targetUrl = `http://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=${code}&scale=${scale}&ma=no&datalen=${datalen}`;

            const response = await fetch(targetUrl, {
                headers: { Referer: 'https://finance.sina.com.cn/' },
                cache: 'no-store',
            });

            if (!response.ok) throw new Error('Failed to fetch history');

            const data = await response.json();
            return NextResponse.json(data);
        } else if (type === 'search') {
            const key = searchParams.get('key');
            if (!key) {
                return NextResponse.json({ error: 'Key required for search' }, { status: 400 });
            }
            console.log('Searching via Tencent:', key);
            const targetUrl = `https://smartbox.gtimg.cn/s3/?t=all&q=${encodeURIComponent(key)}`;

            const response = await fetch(targetUrl, {
                cache: 'no-store',
            });

            if (!response.ok) {
                return NextResponse.json({ error: 'Search upstream failed' }, { status: 502 });
            }

            const text = await response.text();
            // Format: v_hint="sh~600105~永鼎股份~ydgf~GP-A~1^..."
            const match = text.match(/v_hint="([^"]*)"/);

            if (!match || !match[1] || match[1] === 'N') {
                return NextResponse.json([]);
            }

            const rawData = match[1];
            // Decode unicode escape sequences if present
            const safeStr = `"${rawData}"`;
            let decodedStr = rawData;
            try {
                decodedStr = JSON.parse(safeStr);
            } catch (e) {
                // ignore
            }

            const results = decodedStr.split('^').map((item: string) => {
                const parts = item.split('~');
                // sh~600105~永鼎股份~ydgf~GP-A~1
                if (parts.length < 3) return null;

                const market = parts[0];
                const codeRaw = parts[1];
                const name = parts[2];
                const type = parts[4];

                let code = `${market}${codeRaw}`;

                if (market === 'us') {
                    // Try to match Sina format
                    const symbol = codeRaw.split('.')[0];
                    code = `gb_${symbol.toLowerCase()}`;
                }

                return { code, name, type, market };
            }).filter((item: any) => item !== null);

            return NextResponse.json(results, {
                headers: { 'Content-Type': 'application/javascript' }
            });

        } else {
            // Fetch Real-time Quote (Single or Batch)
            if (!code && !codes) {
                return NextResponse.json({ error: 'Stock code or codes is required for quote' }, { status: 400 });
            }
            let targetCodes = codes || code;

            // Filter out invalid codes (e.g. Chinese characters) to prevent 500 errors
            if (targetCodes) {
                const validCodePattern = /^[a-zA-Z0-9_.]+$/;
                const codeList = targetCodes.split(',').filter(c => validCodePattern.test(c.trim()));
                if (codeList.length === 0) {
                    return NextResponse.json({ error: 'No valid stock codes provided' }, { status: 400 });
                }
                targetCodes = codeList.join(',');
            }

            // Try Sina first
            try {
                const sinaData = await fetchFromSina(targetCodes!);
                if (sinaData) {
                    return new NextResponse(sinaData, {
                        headers: { 'Content-Type': 'application/javascript' },
                    });
                }
            } catch (e) {
                console.warn('Sina fetch failed, trying Tencent...', e);
            }

            // Fallback to Tencent
            try {
                const tencentData = await fetchFromTencent(targetCodes!);
                return new NextResponse(tencentData, {
                    headers: { 'Content-Type': 'application/javascript' },
                });
            } catch (e) {
                console.error('All stock fetch providers failed:', e);
                return NextResponse.json({ error: 'Failed to fetch stock data from both providers' }, { status: 500 });
            }
        }
    } catch (error) {
        console.error('Stock fetch error:', error);
        return NextResponse.json({ error: 'Failed to fetch stock data' }, { status: 500 });
    }
}

async function fetchFromSina(codes: string): Promise<string | null> {
    const targetUrl = `http://hq.sinajs.cn/list=${codes}`;
    const response = await fetch(targetUrl, {
        headers: { Referer: 'https://finance.sina.com.cn/' },
        cache: 'no-store',
    });

    if (!response.ok) return null;

    const buffer = await response.arrayBuffer();
    const decoder = new TextDecoder('gbk'); // Sina uses GBK
    const text = decoder.decode(buffer);

    // Basic validation: check if it returned valid var definitions
    if (!text.includes('var hq_str_')) return null;

    return text;
}

async function fetchFromTencent(codes: string): Promise<string> {
    // Tencent uses q=code1,code2
    const targetUrl = `http://qt.gtimg.cn/q=${codes}`;
    const response = await fetch(targetUrl, {
        cache: 'no-store',
    });

    if (!response.ok) throw new Error('Tencent fetch failed');

    const buffer = await response.arrayBuffer();
    const decoder = new TextDecoder('gbk'); // Tencent also uses GBK often
    const text = decoder.decode(buffer);

    return mapTencentToSina(text);
}

function mapTencentToSina(tencentText: string): string {
    // Tencent: v_sh600519="1~贵州茅台~600519~1555.00~1548.00~1550.00~...";
    // Sina: var hq_str_sh600519="贵州茅台,1550.00,1548.00,1555.00,...";

    // Use global regex matching for robustness against weird newlines
    const regex = /v_([a-z0-9_]+)="([^"]+)"/g;
    let match;
    const sinaLines = [];

    while ((match = regex.exec(tencentText)) !== null) {
        const varName = match[1];
        const dataStr = match[2];
        const data = dataStr.split('~');

        // ETFs often have fewer fields (~10-20) compared to stocks (30-50)
        // Relax check to 10
        if (data.length < 10) continue;

        const name = data[1];
        const code = data[2];
        const current = data[3];
        const prevClose = data[4];
        const open = data[5];
        const volumeRaw = parseFloat(data[6]);

        // Volume: Tencent volume for CN stocks is often in 'shou' (100 shares). 
        // Sina expects Shares.
        const volume = (volumeRaw * 100).toString();

        // Amount: Tencent usually in 'Wan' (10000). Sina in raw currency.
        let amount = "0";
        if (data.length > 37) {
            const amountRaw = parseFloat(data[37]);
            amount = (amountRaw * 10000).toString();
        }

        // Safety for fields that might be missing in ETFs
        const high = data[33] || current; // Fallback to current
        const low = data[34] || current;

        // Date/Time handling
        const dateRaw = data[30] || "";
        const date = dateRaw.length >= 8 ? dateRaw.substring(0, 8) : "";
        const formattedDate = date.length === 8 ? `${date.substring(0, 4)}-${date.substring(4, 6)}-${date.substring(6, 8)}` : "";

        const time = dateRaw.length >= 14 ? dateRaw.substring(8, 14) : "";
        const formattedTime = time.length === 6 ? `${time.substring(0, 2)}:${time.substring(2, 4)}:${time.substring(4, 6)}` : "";

        // Bids/Asks might be missing
        const bid = data[9] || "0";
        const ask = data[19] || "0";

        // Construct Sina compatible string
        // Order: Name(0), Open(1), Prev(2), Current(3), High(4), Low(5), Bid(6), Ask(7), Vol(8), Amt(9), ... Date(30), Time(31)
        const sinaData = [
            name,
            open,
            prevClose,
            current,
            high,
            low,
            bid,
            ask,
            volume,
            amount,
            // extended fields... mock 10-29 with 0
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            formattedDate,  // 30
            formattedTime   // 31
        ].join(',');

        sinaLines.push(`var hq_str_${varName}="${sinaData}";`);
    }

    return sinaLines.join('\n');
}
