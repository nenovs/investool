import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// Helper to fetch history from Sina
async function fetchHistoryFromSina(code: string, scale = 240, datalen = 60) {
    const url = `http://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=${code}&scale=${scale}&ma=no&datalen=${datalen}`;
    try {
        const res = await fetch(url, {
            headers: { Referer: 'https://finance.sina.com.cn/' },
            cache: 'no-store' // Critical for Vercel: Don't cache the fetch!
        });
        if (!res.ok) throw new Error(`Sina API error: ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data)) return data;
        return [];
    } catch (e) {
        console.warn(`Failed to fetch Sina history for ${code}:`, e);
        return [];
    }
}

export async function GET(request: Request) {
    // Basic auth protection (Optional: Vercel CRON_SECRET)
    // For now, we allow it.

    console.log('Starting daily history update...');

    try {
        // 1. Get all unique stock codes
        const { data: selfService } = await supabaseAdmin.from('selfservice').select('stock_code, stock_name');
        const { data: candidates } = await supabaseAdmin.from('candidatelist').select('stock_code, stock_name');
        const { data: sectors } = await supabaseAdmin.from('sectorperform').select('stock_code, stock_name');

        const combined = [
            ...(selfService || []),
            ...(candidates || []),
            ...(sectors || [])
        ];

        const uniqueStocks = new Map();
        combined.forEach(s => uniqueStocks.set(s.stock_code, s.stock_name));

        const results = [];
        let updatedCount = 0;

        // 2. Process each stock
        // Note: Vercel Hobby timeout is ~10s. Pro is 60s.
        // 70 stocks * 50ms delay = 3.5s. Fetching takes ~100-200ms each.
        // Parallel fetching in batches might be better if time is tight.
        // Let's do batches of 5 to speed up.

        const codes = Array.from(uniqueStocks.keys());
        const BATCH_SIZE = 5;

        for (let i = 0; i < codes.length; i += BATCH_SIZE) {
            const batch = codes.slice(i, i + BATCH_SIZE);
            await Promise.all(batch.map(async (code) => {
                const name = uniqueStocks.get(code);
                const history = await fetchHistoryFromSina(code, 240, 60);

                if (history && history.length > 0) {
                    const records = history.map((h: any) => ({
                        stock_code: code,
                        stock_name: name,
                        date: h.day,
                        price: parseFloat(h.close),
                        volume: parseFloat(h.volume),
                        change_percent: 0
                    }));

                    // Simple logic for Change%: (Curr - Prev)/Prev
                    for (let j = 0; j < records.length; j++) {
                        if (j > 0) {
                            const prev = records[j - 1].price;
                            const curr = records[j].price;
                            if (prev > 0) {
                                records[j].change_percent = parseFloat(((curr - prev) / prev * 100).toFixed(2));
                            }
                        }
                    }

                    const { error } = await supabaseAdmin.from('stock_history_t1').upsert(records, { onConflict: 'stock_code,date' });
                    if (!error) updatedCount++;
                }
            }));

            // Tiny delay between batches to be nice
            await new Promise(r => setTimeout(r, 100));
        }

        return NextResponse.json({
            success: true,
            message: `Updated ${updatedCount} stocks out of ${codes.length}`,
            count: updatedCount
        });

    } catch (error) {
        console.error('Cron Update Error:', error);
        return NextResponse.json({ error: 'Failed to update history' }, { status: 500 });
    }
}
