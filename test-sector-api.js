const https = require('http');

const codesToTest = [
    'sh000001', // Baseline
    'new_hy_01801085', // Industry
    'new_gn_01801085', // Concept
    'bk_01801085',     // Block
    'sinaindustry_01801085' // Legacy
];

function testCode(code) {
    return new Promise((resolve) => {
        const url = `http://hq.sinajs.cn/list=${code}`;
        console.log(`\nTesting: ${code}`);

        const req = https.get(url, {
            headers: { 'Referer': 'https://finance.sina.com.cn/' }
        }, (res) => {
            let data = '';
            const decoder = new TextDecoder('gbk');

            res.on('data', chunk => {
                // Decode chunk immediately if possible, or just accumulate buffer
                // For simplicity in this test, we'll just use string concatenation 
                // but we really should handle encoding. 
                // However, the variable name `hq_str_...` is ASCII, so we can find it.
                data += chunk;
            });

            res.on('end', () => {
                // Try to find the variable definition
                // var hq_str_code="...";
                const match = data.match(/hq_str_([^=]+)="([^"]*)"/);
                if (match) {
                    const val = match[2];
                    if (val.length > 0) {
                        console.log(`[SUCCESS] ${code} -> Data length: ${val.length}`);
                        console.log(`Sample: ${val.substring(0, 50)}...`);
                    } else {
                        console.log(`[EMPTY] ${code} -> Variable found but empty value.`);
                    }
                } else {
                    console.log(`[FAIL] ${code} -> No variable definition found.`);
                    console.log(`Raw: ${data.substring(0, 100)}`);
                }
                resolve();
            });
        });

        req.on('error', (e) => {
            console.error(`Error: ${e.message}`);
            resolve();
        });
    });
}

async function run() {
    for (const code of codesToTest) {
        await testCode(code);
        await new Promise(r => setTimeout(r, 200));
    }
}

run();
