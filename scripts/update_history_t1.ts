
import { createClient } from '@supabase/supabase-js';


// Initialize Supabase Admin Client
const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF';
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);

// Helper to fetch history from Sina
async function fetchHistoryFromSina(code: string, scale = 240, datalen = 60) {
    const url = `http://money.finance.sina.com.cn/quotes_service/api/json_v2.php/CN_MarketData.getKLineData?symbol=${code}&scale=${scale}&ma=no&datalen=${datalen}`;
    try {
        const res = await fetch(url, { headers: { Referer: 'https://finance.sina.com.cn/' } });
        if (!res.ok) throw new Error(`Sina API error: ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data)) return data;
        return [];
    } catch (e) {
        console.warn(`Failed to fetch Sina history for ${code}:`, e);
        return [];
    }
}

async function updateHistory() {
    console.log('Starting history update...');

    // 1. Get all unique stock codes from all tables
    const { data: selfService } = await supabase.from('selfservice').select('stock_code, stock_name');
    const { data: candidates } = await supabase.from('candidatelist').select('stock_code, stock_name');
    const { data: sectors } = await supabase.from('sectorperform').select('stock_code, stock_name');

    const combined = [
        ...(selfService || []),
        ...(candidates || []),
        ...(sectors || [])
    ];

    // Deduplicate
    const uniqueStocks = new Map();
    combined.forEach(s => uniqueStocks.set(s.stock_code, s.stock_name));

    console.log(`Found ${uniqueStocks.size} unique stocks.`);

    // 2. Process each stock
    for (const [code, name] of uniqueStocks.entries()) {
        console.log(`Processing ${code} (${name})...`);
        const history = await fetchHistoryFromSina(code, 240, 60);

        if (history && history.length > 0) {
            // Transform for DB
            const records = history.map((h: any) => ({
                stock_code: code,
                stock_name: name,
                date: h.day,
                price: parseFloat(h.close),
                volume: parseFloat(h.volume),
                change_percent: 0
            }));

            // Calc Change %
            for (let i = 0; i < records.length; i++) {
                if (i > 0) {
                    const prev = records[i - 1].price;
                    const curr = records[i].price;
                    if (prev > 0) {
                        records[i].change_percent = parseFloat(((curr - prev) / prev * 100).toFixed(2));
                    } else {
                        records[i].change_percent = 0;
                    }
                } else {
                    records[i].change_percent = 0; // First point no context
                }
            }

            // Batch Upsert
            const { error } = await supabase.from('stock_history_t1').upsert(records, { onConflict: 'stock_code,date' });

            if (error) {
                console.error(`Error saving ${code}:`, error);
            } else {
                console.log(`Saved ${records.length} records for ${code}.`);
            }
        } else {
            console.log(`No history found for ${code}.`);
        }

        // Delay to avoid rate limiting
        await new Promise(r => setTimeout(r, 200));
    }

    console.log('History update complete.');
}

updateHistory().then(() => process.exit(0)).catch(e => {
    console.error(e);
    process.exit(1);
});
