'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');

// 各模块共享同一脚本作用域。场景最先初始化，ui 最后启动渲染。
const modules = [
  'scene', 'damage', 'finishes', 'hall', 'workshop', 'compat', 'motion',
  'audio', 'counter', 'effects', 'beacons', 'controls', 'rendering', 'ui'
];
const app = modules.map(name => read('src/' + name + '.js')).join('\n');
new Function(app); // 只检查拼接后的语法，不在 Node.js 中运行浏览器代码。

const three = read('node_modules/three/build/three.min.js');
const license = file => '/*\n' + read(file).trimEnd() + '\n*/\n';
let html = read('src/shell.html');
for (const [marker, source] of [
  ['/*THREE*/', license('node_modules/three/LICENSE') + three],
  ['/*APP*/', license('LICENSE') + app]
]) {
  if (html.split(marker).length !== 2) throw new Error('模板占位符缺失或重复 ' + marker);
  html = html.replace(marker, () => source);
}
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist', 'CoreBeat.html'), html);
console.log('已生成 dist/CoreBeat.html');
