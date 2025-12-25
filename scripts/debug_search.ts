
import { createServer } from 'http';

// We can't easily run the Next.js API route directly in this script context without the whole app.
// But we can verify what the Sina API returns for Chinese queries using 'fetch'.

async function testSearchLocal(query: string) {
    console.log(`Testing search for: ${query}`);
    // Direct call to Sina (simulating what the server does)
    // Note: Sina might require GBK query encoding if simple URL param doesn't work.
    // Try standard encoded Component first.
    const url = `http://suggest3.sinajs.cn/suggest/type=&key=${encodeURIComponent(query)}`;
    console.log(`URL: ${url}`);

    try {
        const res = await fetch(url, {
            headers: {
                'Referer': 'https://finance.sina.com.cn/'
            }
        });
        const buffer = await res.arrayBuffer();
        const decoder = new TextDecoder('gbk');
        const text = decoder.decode(buffer);
        console.log(`Result: ${text.substring(0, 100)}...`);
    } catch (e) {
        console.error(e);
    }
}

// Run tests
async function run() {
    await testSearchLocal('茅台'); // Maotai (Chinese)
    await testSearchLocal('mt');   // MT (Pinyin/Fuzzy)
    await testSearchLocal('600519'); // Code
}

run();
