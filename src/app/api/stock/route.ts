import { NextResponse } from 'next/server';

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const type = searchParams.get('type') || 'quote';

    if (!code) {
        return NextResponse.json({ error: 'Stock code is required' }, { status: 400 });
    }

    try {
        if (type === 'history') {
            // Fetch K-line data (Day level for now, scale=240)
            // scale: 5=5min, 15=15min, 30=30min, 60=60min, 240=Day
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
        } else {
            // Fetch Real-time Quote
            const targetUrl = `http://hq.sinajs.cn/list=${code}`;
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
