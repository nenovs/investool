
import { createClient } from '@supabase/supabase-js';

// Configuration
const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface SectorItem {
    code: string;
    name: string;
    tags: string[];
}

const sectors: SectorItem[] = [
    { code: 'sz159732', name: '消费电子ETF', tags: ['消费电子'] },
    { code: 'sz159755', name: '电池ETF', tags: ['电池'] },
    { code: 'sh512480', name: '半导体ETF', tags: ['半导体'] },
    { code: 'sz159583', name: '通信设备', tags: ['板块', '1月中入', '高位中', '耐心等待'] },
    { code: 'sh516870', name: '智能汽车ETF', tags: ['汽车零部件'] },
    { code: 'sz159869', name: '游戏ETF', tags: ['游戏传媒'] },
    { code: 'sh512660', name: '军工ETF', tags: ['军工'] },
];

async function addSectors() {
    console.log('Starting Sector Import...');

    for (const item of sectors) {
        console.log(`Processing ${item.name} (${item.code})...`);

        // Upsert into sectorperform table
        const { error } = await supabase.from('sectorperform').upsert({
            stock_code: item.code,
            stock_name: item.name,
            tags: item.tags,
            is_pinned_bottom: false // Default
        }, { onConflict: 'stock_code' });

        if (error) {
            console.error(`Error upserting ${item.code}:`, error.message);
        } else {
            console.log(`Success: ${item.name}`);
        }
    }

    console.log('Sector Import Complete.');
}

addSectors();
