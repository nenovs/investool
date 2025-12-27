const iconv = require('iconv-lite');
// Check encoding
const buf = Buffer.from([0xD3, 0xC0, 0xB6, 0xA6]);
console.log('Hex D3 C0 B6 A6 ->', iconv.decode(buf, 'gbk'));

// Check MaoTai
const buf2 = iconv.encode('茅台', 'gbk');
let str2 = '';
for (let b of buf2) str2 += '%' + b.toString(16).toUpperCase();
console.log('茅台 Encoded:', str2);
