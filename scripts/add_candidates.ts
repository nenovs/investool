
import { createClient } from '@supabase/supabase-js';

// Configuration
const SUPABASE_URL = 'https://hzkvilppyljwieaokiqp.supabase.co';
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'sb_secret_wbM6EnYKuwzcKaeU1H9qEQ_dYVuEtHF';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface StockItem {
    code: string;
    name?: string; // Optional, we might need to fetch it or just use what we have/put placeholder
    tags: string[];
    is_pinned_bottom?: boolean;
}

const pinnedStocks: StockItem[] = [
    { code: 'sz002080', name: '中材科技', tags: ['玻璃纤维', '高位震荡'], is_pinned_bottom: true },
    { code: 'sz002463', name: '沪电股份', tags: ['待观察'], is_pinned_bottom: true },
    { code: 'sh600601', name: '方正科技', tags: ['待观察'], is_pinned_bottom: true },
    { code: 'sz002326', name: '永太科技', tags: ['待观察', '化学制品', '探底中'], is_pinned_bottom: true },
    { code: 'sz000338', name: '潍柴动力', tags: ['待观察', '汽车零件', '高位待低吸'], is_pinned_bottom: true },
    { code: 'sh603083', name: '剑桥科技', tags: ['待观察', '上涨中'], is_pinned_bottom: true },
    { code: 'sz002237', name: '恒邦股份', tags: ['待观察', '低位', '低位待吸', '黄金'], is_pinned_bottom: true },
    { code: 'sz002340', name: '格林美', tags: ['待观察', '固态电池', '低位待吸', '探底中'], is_pinned_bottom: true },
    { code: 'sz002896', name: '中大力德', tags: ['待观察'], is_pinned_bottom: true },
    { code: 'sz001301', name: '尚太科技', tags: ['待观察'], is_pinned_bottom: true },
    { code: 'sz002083', name: '孚日股份', tags: ['待观察'], is_pinned_bottom: true },
    { code: 'sh601869', name: '长飞光纤', tags: ['待观察'], is_pinned_bottom: true },
];

const normalStocks: StockItem[] = [
    { code: 'sz002396', name: '星网锐捷', tags: ['待观察', '低位待吸', '考虑入', '通信'] },
    { code: 'sh603876', name: '鼎胜新材', tags: ['缩量不跌', '上涨信号', '考虑入', '固态电池', '工业金属', '耐心观察'] },
    { code: 'sh600707', name: '彩虹股份', tags: ['光电子', '消费显示器', '高位危险', '高位待低吸', '耐心观察'] },
    { code: 'sh600958', name: '东方证券', tags: ['待观察', '券商', '上涨中', '低位待吸', '耐心观察', '考虑入'] },
    { code: 'sh600522', name: '中天科技', tags: ['待观察', '通信', '缩量上涨', '上涨信号', '中期持', '耐心观察'] },
    { code: 'sh605133', name: '峰泰股份', tags: ['待观察', '放量中', '汽车零件', '上涨中', '耐心观察', '长期涨', '探底中', '考虑入', '高位危险'] },
    { code: 'sh603767', name: '中马传动', tags: ['待观察', '低位待吸', '上涨信号', '缩量不跌', '耐心观察', '考虑入'] },
    { code: 'sz001330', name: '博纳影业', tags: ['上涨中', '待回调', '涨停1', '耐心观察'] },
    { code: 'sz000400', name: '许继电气', tags: ['待观察'] }, // Assuming default tag if empty
    { code: 'sz002212', name: '天融信', tags: ['待观察'] },
    { code: 'sz002472', name: '双环传动', tags: ['待观察'] },
    { code: 'sz002733', name: '雄韬股份', tags: ['待观察'] },
    { code: 'sz000980', name: '众泰汽车', tags: ['待观察'] },
    { code: 'sz000572', name: '海马汽车', tags: ['待观察'] },
    { code: 'sz002863', name: '今飞凯达', tags: ['待观察'] },
    { code: 'sz002886', name: '沃特股份', tags: ['待观察', '机器人塑料', '上涨中', '低位', '低位待吸', '12.20后看'] },
    { code: 'sz000555', name: '神州信息', tags: ['待观察', 'IT服务', '触底反弹中', '12.20后看'] },
    { code: 'sz002298', name: '中电鑫龙', tags: ['待观察', '耐心观察'] },
    { code: 'sz002741', name: '光华科技', tags: ['待观察', '固态电池', '化学', '触底反弹中', '考虑入'] },
    { code: 'sz002632', name: '道明光学', tags: ['待观察', '机器人塑料', '固态电池', '化学制品', '高位危险', '高位待低吸'] },
    { code: 'sz002420', name: '毅昌科技', tags: ['待观察', '触底反弹中', '12.20后看'] },
    { code: 'sh600143', name: '金发科技', tags: ['待观察', '机器人塑料', '无热度'] },
    { code: 'sh600877', name: '电科芯片', tags: ['待观察', '半导体', '高位危险', '高位震荡', '耐心观察'] },
    { code: 'sh600095', name: '湘财股份', tags: ['待观察', '低位待吸', '券商', '耐心观察', '考虑入'] },
    { code: 'sh601377', name: '兴业证券', tags: ['待观察', '券商', '上涨中', '耐心观察'] },
    { code: 'sh600120', name: '浙江东方', tags: ['待观察', '券商', '低位待吸', '缩量不跌', '耐心观察'] },
    { code: 'sh600152', name: '维科技术', tags: ['固态电池', '探底中'] },
    { code: 'sh603068', name: '博通集成', tags: ['半导体', '探底中', '耐心观察'] },
];

async function addCandidates() {
    console.log('Starting Candidate Import...');

    // Combine lists, processing Pinned (Text) second so they overwrite any collisions if any (though codes seem unique mostly)
    // Actually, upsert will handle updates.

    // Process Normal Stocks
    for (const stock of normalStocks) {
        console.log(`Processing ${stock.name} (${stock.code})...`);
        const { error } = await supabase.from('candidatelist').upsert({
            stock_code: stock.code,
            stock_name: stock.name,
            tags: stock.tags,
            // Don't overwrite pin status if it exists, or set default false? 
            // We'll leave pin status alone for normal stocks if they already exist, 
            // but for new inserts defaults (null/false) apply.
            // Upsert syntax: if we don't specify a column, it keeps old value ON CONFLICT UPDATE? 
            // No, Supabase upsert replaces the row by default unless we specify `onConflict` and `ignoreDuplicates`. 
            // To do a partial update on conflict without replacing everything, we need to be careful.
            // But here, we WANT to set the tags. We can assume is_pinned_bottom is false for these if not specified? 
            // Let's explicitly set is_pinned_bottom to false for 'normal' ones to clear any old state? 
            // Or maybe better: just ensure we don't accidentally pin them.
            is_pinned_bottom: false
        }, { onConflict: 'stock_code' });

        if (error) console.error(`Error upserting ${stock.code}:`, error.message);
    }

    // Process Pinned Stocks
    for (const stock of pinnedStocks) {
        console.log(`Processing PINNED ${stock.name} (${stock.code})...`);
        const { error } = await supabase.from('candidatelist').upsert({
            stock_code: stock.code,
            stock_name: stock.name,
            tags: stock.tags,
            is_pinned_bottom: true
        }, { onConflict: 'stock_code' });

        if (error) console.error(`Error upserting ${stock.code}:`, error.message);
    }

    console.log('Candidate Import Complete.');
}

addCandidates();
