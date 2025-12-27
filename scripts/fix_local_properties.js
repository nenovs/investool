const fs = require('fs');
const path = require('path');

// Target file
const target = path.join(__dirname, '../android/local.properties');

// User path with Chinese chars: C:\Users\小马\AppData\Local\Android\Sdk
// Java properties need backslash escaping and unicode escaping for non-latin1.

// "小" = \u5C0F
// "马" = \u9A6C
const content = "sdk.dir=C\\:\\\\Users\\\\\\u5C0F\\u9A6C\\\\AppData\\\\Local\\\\Android\\\\Sdk";

// Or cleaner: write as ISO-8859-1 string? 
// fs.writeFileSync writes UTF-8 by default.
// But Java properties reader (in older Gradle/Java versions) expects ISO-8859-1.
// If valid UTF-8 is written, newer Java might read it if configured?
// BUT standard safety is to use \u escapes.

console.log('Writing local.properties to:', target);
console.log('Content:', content);

fs.writeFileSync(target, content, { encoding: 'utf8' });
// Note: If we write \uXXXX literal in file, it is ASCII compatible.

console.log('Done.');
