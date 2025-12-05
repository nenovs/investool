const https = require('http');

const codes = [
    'sz240200', // User example: Metal New Materials
    'sh000001', // Control: Shanghai Index
    'bk0478',   // EastMoney style block code?
    'sz399006', // ChiNext
    'sh000300'  // CSI 300
];

// Tencent API
function testTencent(code) {
    return new Promise((resolve) => {
        const url = `http://qt.gtimg.cn/q=${code}`;
        console.log(`Testing Tencent: ${code} -> ${url}`);

        const req = https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                // Tencent returns GBK usually, but for simple check we look for content
                // v_sz240200="1~..."
                if (data.includes(`v_${code}=`) || data.includes(`v_s_${code}=`)) {
                    console.log(`[TENCENT SUCCESS] ${code}: ${data.substring(0, 50)}...`);
                } else {
                    console.log(`[TENCENT FAIL] ${code}: ${data.substring(0, 50)}...`);
                }
                resolve();
            });
        });
        req.on('error', (e) => {
            console.error(`Tencent Error: ${e.message}`);
            resolve();
        });
    });
}

// Sina API
function testSina(code) {
    return new Promise((resolve) => {
        const url = `http://hq.sinajs.cn/list=${code}`;
        console.log(`Testing Sina: ${code} -> ${url}`);

        const req = https.get(url, {
            headers: { 'Referer': 'https://finance.sina.com.cn/' }
        }, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                if (data.includes('hq_str_') && !data.includes('=""')) {
                    // Check if value is empty string
                    const match = data.match(/hq_str_([^=]+)="([^"]*)"/);
                    if (match && match[2].length > 0) {
                        console.log(`[SINA SUCCESS] ${code}: ${match[2].substring(0, 50)}...`);
                    } else {
                        console.log(`[SINA EMPTY] ${code}`);
                    }
                } else {
                    console.log(`[SINA FAIL] ${code}`);
                }
                resolve();
            });
        });
        req.on('error', (e) => {
            console.error(`Sina Error: ${e.message}`);
            resolve();
        });
    });
}

async function run() {
    console.log('--- Starting API Tests ---');
    for (const code of codes) {
        await testTencent(code);
        await testSina(code);
        await new Promise(r => setTimeout(r, 200));
    }
}

run();
