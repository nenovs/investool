import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const codes = searchParams.get('codes');
    const type = searchParams.get('type') || 'quote';

    // Validation removed from top-level to handle different types
    // if (!code && !codes) ...

    try {
        if (type === 'history') {
            if (!code) return NextResponse.json({ error: 'Single code required for history' }, { status: 400 });

            // 1. Try Fetching from DB (stock_history_t1)
            // Users want to prioritize the persistent DB history
            // We'll trust the DB has the "rolled" data if the script runs daily.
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
                    dbHistory.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

                    const formatted = dbHistory.map(h => ({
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
            // Decode unicode escape sequences if present (Tencent sometimes returns \uXXXX)
            // But simple way is JSON.parse logic or just rely on JS string handling if it's not double escaped.
            // Usually fetch.text() decodes UTF-8. \u escapes are literal characters in JS source.
            // We can reconstruct a JSON string to parse it safely.
            const safeStr = `"${rawData}"`;
            let decodedStr = rawData;
            try {
                decodedStr = JSON.parse(safeStr);
            } catch (e) {
                // ignore
            }

            const results = decodedStr.split('^').map(item => {
                const parts = item.split('~');
                // sh~600105~永鼎股份~ydgf~GP-A~1
                if (parts.length < 3) return null;

                const market = parts[0];
                const codeRaw = parts[1];
                const name = parts[2];
                const type = parts[4];

                let code = `${market}${codeRaw}`;

                // US Fix: Tencent returns 'us~aapl.oq', Sina expects 'gb_aapl'? 
                // Currently app uses sina for quotes. 
                // Sina US: gb_aapl (lowercase). 
                // Tencent market 'us'. 
                if (market === 'us') {
                    // Try to match Sina format
                    const symbol = codeRaw.split('.')[0];
                    code = `gb_${symbol.toLowerCase()}`;
                }

                // Filter types: GP-A, GP-B, GP (HK), US (GP-US?), ETF (GP-?-ETF?)
                // Tencent types are a bit messy: 'GP-A', 'GP-B', 'GP' (HK/US often just GP or specific)
                // Let's accept everything for now but prioritize known ones in frontend if needed.

                return { code, name, type, market };
            }).filter(item => item !== null);

            return NextResponse.json(results, {
                headers: { 'Content-Type': 'application/javascript' }
            });

        } else {
            // Fetch Real-time Quote (Single or Batch)
            if (!code && !codes) {
                return NextResponse.json({ error: 'Stock code or codes is required for quote' }, { status: 400 });
            }
            const targetCodes = codes || code;
            const targetUrl = `http://hq.sinajs.cn/list=${targetCodes}`;
            const response = await fetch(targetUrl, {
                headers: { Referer: 'https://finance.sina.com.cn/' },
                cache: 'no-store',
            });

            if (!response.ok) throw new Error('Failed to fetch quote');

            const buffer = await response.arrayBuffer();
            const decoder = new TextDecoder('gbk');
            const text = decoder.decode(buffer);

            return new NextResponse(text, {
                headers: { 'Content-Type': 'application/javascript' },
            });
        }
    } catch (error) {
        console.error('Stock fetch error:', error);
        return NextResponse.json({ error: 'Failed to fetch stock data' }, { status: 500 });
    }
}
