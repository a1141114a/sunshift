// Build the offline game with the Node.js standard library.
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const modules = [
  'track', 'props', 'asphalt', 'city', 'sky', 'world',
  'cars', 'audio', 'physics', 'render', 'hud', 'main'
];
const game = modules.map(name => read('src/' + name + '.js')).join('\n\n');
// Retain the UMD expression when removing the legacy build warning.
const three = read('vendor/three.min.js').replace(/^console\.warn\(.*?\),\s*/, '!');
const license = read('vendor/THREE-LICENSE.txt');
const scripts = [
  '<script>', '/*', license, '*/', three, '</script>',
  '<script>', '(()=>{', '"use strict";', game, '})();', '</script>'
].join('\n');
const html = read('src/screen.html')
  .replace('<!--GAME-->', () => scripts)
  .replace('/*STYLE*/', () => read('src/style.css'));
fs.writeFileSync(path.join(__dirname, 'index.html'), html);
console.log('Built index.html');
