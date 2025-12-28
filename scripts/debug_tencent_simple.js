const http = require('http');

const codes = 'sz159732,sh600519';
const url = `http://qt.gtimg.cn/q=${codes}`;

console.log(`Fetching ${url}`);

http.get(url, (res) => {
    const data = [];
    res.on('data', (chunk) => {
        data.push(chunk);
    });
    res.on('end', () => {
        const buffer = Buffer.concat(data);
        const decoder = new TextDecoder('gbk');
        const text = decoder.decode(buffer);
        console.log('--- Raw Tencent Response ---');
        console.log(text);
        console.log('----------------------------');

        mapTencentToSina(text);
    });
}).on('error', (err) => {
    console.error('Error:', err.message);
});

function mapTencentToSina(tencentText) {
    const regex = /v_([a-z0-9_]+)="([^"]+)"/g;
    let match;
    const results = [];

    // Global Regex Match Loop
    while ((match = regex.exec(tencentText)) !== null) {
        const varName = match[1];
        const dataStr = match[2];
        const data = dataStr.split('~');

        console.log(`Code: ${varName}, Data Length: ${data.length}`);

        if (data.length < 5) { // Relaxed
            console.log('Skipped due to length < 5');
            continue;
        }

        const name = data[1];
        const code = data[2];
        const current = data[3];
        const prevClose = data[4];
        const open = data[5];
        const volumeRaw = parseFloat(data[6]);

        console.log(`Code: ${code}, Name: ${name}, VolRaw: ${volumeRaw}, Current: ${current}`);

        const volume = (volumeRaw * 100).toString();

        let amount = "0";
        if (data.length > 37) {
            const amountRaw = parseFloat(data[37]);
            amount = (amountRaw * 10000).toString();
        }

        const high = data[33] || "0";
        const low = data[34] || "0";
        const dateRaw = data[30] || "";

        const date = dateRaw.substring(0, 8);
        const formattedDate = date.length === 8 ? `${date.substring(0, 4)}-${date.substring(4, 6)}-${date.substring(6, 8)}` : "";
        const time = dateRaw.length >= 14 ? dateRaw.substring(8, 14) : "";
        const formattedTime = time.length === 6 ? `${time.substring(0, 2)}:${time.substring(2, 4)}:${time.substring(4, 6)}` : "";

        const bid = data[9] || "0";
        const ask = data[19] || "0";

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

        const res = `var hq_str_${varName}="${sinaData}";`;
        console.log('Mapped:', res);
        results.push(res);
    }
    return results.join('\n');
}
