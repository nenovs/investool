import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const codes = searchParams.get('codes');
    const type = searchParams.get('type') || 'quote';

    if (!code && !codes) {
        return NextResponse.json({ error: 'Stock code or codes is required' }, { status: 400 });
    }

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
            if (!key) return NextResponse.json({ error: 'Key required for search' }, { status: 400 });

            console.log('Searching for:', key);
            // https://suggest3.sinajs.cn/suggest/type=&key=mao&name=suggestdata_1734947743916
            // We can rely on default suggestdata var name
            const targetUrl = `http://suggest3.sinajs.cn/suggest/type=&key=${encodeURIComponent(key)}`;

            const response = await fetch(targetUrl, {
                headers: { Referer: 'https://finance.sina.com.cn/' },
                cache: 'no-store',
            });

            if (!response.ok) throw new Error('Failed to fetch search results');

            const buffer = await response.arrayBuffer();
            const decoder = new TextDecoder('gbk');
            const text = decoder.decode(buffer);

            // Access-Control-Allow-Origin handled by Next.js if same origin, but we return new response
            return new NextResponse(text, {
                headers: { 'Content-Type': 'application/javascript' }
            });

        } else {
            // Fetch Real-time Quote (Single or Batch)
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
