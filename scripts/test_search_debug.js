const https = require('https');

const queries = ['永鼎', '600105', '00700', 'AAPL'];

function doSearch(key) {
    const url = `https://smartbox.gtimg.cn/s3/?t=all&q=${encodeURIComponent(key)}`;
    console.log(`Searching: ${key} -> ${url}`);

    return new Promise(resolve => {
        https.get(url, (res) => {
            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => {
                const buffer = Buffer.concat(chunks);
                const text = buffer.toString('utf-8'); // UTF-8!

                console.log(`Raw: ${text.substring(0, 100)}...`);

                const match = text.match(/v_hint=\"([^\"]*)\"/);
                if (match && match[1]) {
                    const rawData = match[1];
                    if (!rawData || rawData === 'N') {
                        console.log('Result: NO ITEMS');
                        resolve();
                        return;
                    }
                    const items = rawData.split('^');
                    console.log(`Found ${items.length} items:`);
                    items.slice(0, 5).forEach((item, idx) => {
                        const parts = item.split('~');
                        // Expect: fullcode~name~code~pinyin~type~...
                        console.log(`  [${idx}] Full: ${parts[0]}, Name: ${parts[1]}, Type: ${parts[4]}`);
                    });
                } else {
                    console.log(`Result: NO MATCH`);
                }
                resolve();
            });
        });
    });
}

async function run() {
    for (const q of queries) {
        await doSearch(q);
    }
}

run();
