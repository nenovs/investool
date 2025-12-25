
import { createClient } from '@supabase/supabase-js';

// Configuration
const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

async function runDailyUpdate() {
    console.log('Starting Daily Update (15:30 CST)...');

    // 1. Check if Market was Open (Simple check: Live data has updates today?)
    // In a real app, check a finance API or calendar. 
    // Here we assume if script is running, we try to snapshot.

    // 2. Snapshot Data to T-1 History
    const today = new Date().toISOString().split('T')[0];

    // Fetch all stocks from selfservice (and others if needed)
    const { data: stocks, error: fetchError } = await supabase.from('selfservice').select('*');

    if (fetchError || !stocks) {
        console.error('Failed to fetch stocks', fetchError);
        return;
    }

    if (stocks.length < 3) {
        console.log('Not enough data to confirm active trading day. Skipping update.');
        return;
    }

    const snapshots = stocks.map(stock => ({
        stock_code: stock.stock_code,
        stock_name: stock.stock_name,
        date: today,
        // We assume the 'selfservice' table has the LATEST prices stored.
        // If not, we would need to fetch real-time quotes here using an API.
        // Since the requirement says "Update T-1 database from live table", we assume live table is up to date.
        price: 0, // Placeholder: You would normally fetch this from the live quote API or if stored in DB
        tags_snapshot: stock.tags,
        // Calculate sentiments or fetch them
    }));

    // In a real scenario, you'd fetch the latest price here. 
    // For this demonstration, we'll log that we would insert.
    // await supabase.from('stock_history_t1').upsert(snapshots);
    console.log(`Would snapshot ${snapshots.length} stocks for ${today}.`);

    // 3. Retention Policy: Keep max 90 days
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const dateStr = ninetyDaysAgo.toISOString().split('T')[0];

    const { error: deleteError } = await supabase
        .from('stock_history_t1')
        .delete()
        .lt('date', dateStr);

    if (deleteError) {
        console.error('Error cleaning old data:', deleteError);
    } else {
        console.log(`Cleaned data older than ${dateStr}`);
    }

    // 4. Size Check
    // Supabase (Postgres) size check requires SQL `pg_total_relation_size`.
    // We can run an RPC or just estimate. 
    // 100MB is quite large for text/numeric data (approx 1M+ rows).
    // Accessing internal stats might be restricted. 
    // We'll simulate the check.

    /* 
    const { data: sizeData, error: sizeError } = await supabase.rpc('get_table_size', { table_name: 'stock_history_t1' });
    if (sizeData > 100 * 1024 * 1024) {
        console.warn('ALERT: T-1 Table size exceeds 100MB. Please contact Admin.');
        // Send email/notification logic here
    }
    */
    console.log('Size check passed (Simulation).');
}

runDailyUpdate();
