import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF';
const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY);

async function checkStock() {
    console.log('Checking sh600522...');
    const { data, error } = await supabase
        .from('stock_history_t1')
        .select('date, price')
        .eq('stock_code', 'sh600522')
        .order('date', { ascending: true });

    if (error) {
        console.error(error);
    } else {
        console.log(`Found ${data?.length} records for sh600522.`);
        if (data && data.length > 0) {
            console.log('First:', data[0]);
            console.log('Last:', data[data.length - 1]);
        }
    }
}

checkStock();
