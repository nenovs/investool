
import { createClient } from '@supabase/supabase-js';

// --- Configuration ---
const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
// IMPORTANT: Use the SERVICE_ROLE_KEY (Secret Key) to bypass RLS for data population
const SUPABASE_SERVICE_KEY = 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// --- Data from Screenshots ---

const SELF_SERVICE_DATA = [
    {
        stock_code: 'sh600105',
        stock_name: '永鼎股份',
        tags: ['持有', '涨停1', '上升中', '长期', '可加仓', '通信', '光芯片'],
        industry: 'Technology',
        hot_concepts: ['光子芯片'],
        is_pinned_top: true,
        notes: 'Short term: 40% Red'
    },
    {
        stock_code: 'sz002709',
        stock_name: '天赐材料',
        tags: ['持有', '探底中', '固态电池', '长期', '待低吸1wk', '再涨即入'],
        industry: 'Energy',
        hot_concepts: ['固态电池'],
        is_pinned_top: true
    },
    {
        stock_code: 'sz000070',
        stock_name: '特发信息',
        tags: ['涨停1', '上升中', '通信', '长期', '可加仓', '待高位回调入', '12.10日看'],
        industry: 'Technology',
        hot_concepts: ['通信设备']
    },
    {
        stock_code: 'sz002050',
        stock_name: '三花智控',
        tags: ['机器入', '上升中', '待高抛'],
        industry: 'Manufacturing',
        hot_concepts: ['机器人']
    },
    {
        stock_code: 'sh600487',
        stock_name: '亨通光电',
        tags: ['待观察', '待低吸1wk', '短期', '低买高卖移仓', '尽快出', '缩量上涨', '大涨信号', '可加仓', '通信', '中期持'],
        industry: 'Technology',
        hot_concepts: ['通信']
    },
    {
        stock_code: 'sz002558',
        stock_name: '巨人网络',
        tags: ['上升中', '可加仓', '长期'],
        industry: 'Media',
        hot_concepts: ['游戏']
    },
    {
        stock_code: 'sz000988',
        stock_name: '华工科技',
        tags: ['上升中', '光芯片', '短期', '待高抛'],
        industry: 'Technology',
        hot_concepts: ['光子芯片']
    },
    {
        stock_code: 'sz002396',
        stock_name: '星网锐捷',
        tags: ['通信', '上升中', '长期'],
        industry: 'Technology'
    },
    {
        stock_code: 'sz002624',
        stock_name: '完美世界',
        tags: ['待观察', '游戏2', '待低吸1wk', '缩量上涨', '长期', '低位稳定', '可加仓'],
        industry: 'Media',
        hot_concepts: ['游戏']
    },
    {
        stock_code: 'sh600703',
        stock_name: '三安光电',
        tags: ['待观察', '光电子', '上升中', '中期持'],
        industry: 'Technology',
        hot_concepts: ['光电子']
    },
    {
        stock_code: 'sz002759',
        stock_name: '天际股份',
        tags: ['持有', '待低吸2wk', '探底中', '耐心观察', '固态电池'],
        industry: 'Energy',
        hot_concepts: ['固态电池']
    },
    {
        stock_code: 'sz002466',
        stock_name: '天齐锂业',
        tags: ['能源金属', '上升中', '尽快入', '低买高卖移仓', '绝量不跌', '耐心观察'],
        industry: 'Energy',
        hot_concepts: ['锂电池']
    },
    {
        stock_code: 'sh000001',
        stock_name: '上证指数',
        tags: ['大盘'],
        industry: 'Index'
    },
    {
        stock_code: 'sh603052',
        stock_name: '可川科技',
        tags: ['消费e', '待低吸1wk', '上升中', '短期', '涨停1'],
        industry: 'Technology',
        hot_concepts: ['消费电子']
    },
    {
        stock_code: 'sz002792',
        stock_name: '通宇通讯',
        tags: ['通信', '长期', '待高位回调入', '涨停4连', '耐心观察', '高位高风险', '高换手率'],
        industry: 'Technology'
    },
    {
        stock_code: 'sz002812',
        stock_name: '恩捷股份',
        tags: ['待观察', '半导体'],
        industry: 'Technology'
    },
    {
        stock_code: 'sz002298',
        stock_name: '中电鑫龙',
        tags: ['探底中', '上升中', '尽快入', '低买高卖移仓', '套牢中', '耐心观察'],
        industry: 'Technology'
    },
    {
        stock_code: 'sz000980',
        stock_name: '众泰汽车',
        tags: ['待观察', '上升中', '耐心观察', '长期', '汽车零件', '待高位回调入'],
        industry: 'Auto',
        hot_concepts: ['汽车零件']
    }
];

const CANDIDATE_DATA = [
    {
        stock_code: 'sh603232',
        stock_name: '格尔软件',
        tags: ['上涨中', '软件'],
        industry: 'Technology',
        hot_concepts: ['软件']
    },
    {
        stock_code: 'sh603950',
        stock_name: '长源东谷',
        tags: ['低位待吸', '探底中', '汽车零件', '耐心观察', '长期涨', '缩量中'],
        industry: 'Auto',
        hot_concepts: ['汽车零件']
    },
    {
        stock_code: 'sz002185',
        stock_name: '华天科技',
        tags: ['半导体', '上涨信号', '缩量上涨', '短期股', '高位抛售'],
        industry: 'Technology',
        hot_concepts: ['半导体']
    },
    {
        stock_code: 'sz002213',
        stock_name: '大为股份',
        tags: ['半导体', '考虑入', '长期涨', '触底反弹', '探底中', '耐心观察'],
        industry: 'Technology'
    }
];

// Helper to seed data
async function seedTable(tableName: string, data: any[]) {
    console.log(`Seeding ${tableName}...`);

    // 1. Clear existing data (Optional: for development only)
    // await supabase.from(tableName).delete().neq('id', 0); 

    // 2. Insert/Upsert
    const { error } = await supabase
        .from(tableName)
        .upsert(data, { onConflict: 'stock_code' });

    if (error) {
        console.error(`Error seeding ${tableName}:`, error);
    } else {
        console.log(`Successfully seeded ${tableName} with ${data.length} items.`);
    }
}

async function main() {
    await seedTable('selfservice', SELF_SERVICE_DATA);
    await seedTable('candidatelist', CANDIDATE_DATA);
    // Duplicate structure for sectorperform for now as user didn't specify different data
    await seedTable('sectorperform', SELF_SERVICE_DATA.slice(0, 5));

    console.log('Database population complete.');
}

main();
