
// Simulate the backend fetch for ETF
async function debugETF() {
    const code = 'sz159732'; // 消费电子ETF
    console.log(`Debug fetching ${code}...`);

    // Target URL used in API route
    const targetUrl = `http://hq.sinajs.cn/list=${code}`;

    try {
        const response = await fetch(targetUrl, {
            headers: { Referer: 'https://finance.sina.com.cn/' },
            cache: 'no-store',
        });

        const buffer = await response.arrayBuffer();
        const decoder = new TextDecoder('gbk'); // Sina uses GBK
        const text = decoder.decode(buffer);

        console.log('Raw Response (Decoded):', text);

        // Check regex matching
        const match = text.match(/hq_str_([^=]+)="([^"]+)"/);
        if (match) {
            const dataStr = match[2];
            const data = dataStr.split(',');
            console.log('Parsed Data Array:', data);
            console.log('Name (Index 0):', data[0]);
            console.log('Open (Index 1):', data[1]);
        } else {
            console.log('Regex match failed');
        }

    } catch (e) {
        console.error('Fetch error:', e);
    }
}

debugETF();
