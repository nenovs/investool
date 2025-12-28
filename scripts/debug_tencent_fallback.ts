import { fetch } from 'undici';

async function fetchFromTencent(codes: string) {
    const targetUrl = `http://qt.gtimg.cn/q=${codes}`;
    console.log(`Fetching ${targetUrl}`);
    const response = await fetch(targetUrl);
    const buffer = await response.arrayBuffer();
    const decoder = new TextDecoder('gbk');
    const text = decoder.decode(buffer);
    console.log('--- Raw Tencent Response ---');
    console.log(text);
    console.log('----------------------------');
    return mapTencentToSina(text);
}

function mapTencentToSina(tencentText: string): string {
    const lines = tencentText.split(';').filter(l => l.trim());
    const sinaLines = lines.map(line => {
        const match = line.match(/v_([a-z0-9_]+)="([^"]+)"/);
        if (!match) return '';

        const varName = match[1];
        const dataStr = match[2];
        const data = dataStr.split('~');

        if (data.length < 30) return '';

        const name = data[1];
        const code = data[2];
        const current = data[3];
        const prevClose = data[4];
        const open = data[5];
        const volumeRaw = parseFloat(data[6]);
        const volume = (volumeRaw * 100).toString();

        const amountRaw = parseFloat(data[37]);
        const amount = (amountRaw * 10000).toString();

        const high = data[33];
        const low = data[34];
        const date = data[30].substring(0, 8);
        const formattedDate = `${date.substring(0, 4)}-${date.substring(4, 6)}-${date.substring(6, 8)}`;
        const time = data[30].substring(8, 14);
        const formattedTime = `${time.substring(0, 2)}:${time.substring(2, 4)}:${time.substring(4, 6)}`;

        const bid = data[9];
        const ask = data[19];

        const sinaData = [
            name,
            open,
            prevClose,
            current,
            high,
            low,
            bid,
            ask,
            volume,
            amount,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            formattedDate,
            formattedTime
        ].join(',');

        return `var hq_str_${varName}="${sinaData}";`;
    });

    return sinaLines.join('\n');
}

// Test with an ETF code from user's sectors (e.g., sz159732 消费电子) and a stock (sh600519)
const codes = 'sz159732,sh600519';
fetchFromTencent(codes).then(result => {
    console.log('--- Mapped Sina Format ---');
    console.log(result);
});
