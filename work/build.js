const fs = require('fs');
const path = require('path');
const root = __dirname;
const out = path.join(root, '..', 'quidditch.html');

let three = fs.readFileSync(path.join(root, 'three.min.js'), 'utf8');
// drop the r150+ deprecation console.warn so the console stays clean,
// keeping the comma so the following function expression still parses
three = three.replace(/^console\.warn\('Scripts "build\/three\.js".*?\),\n/, 'void 0,\n');
if (three.includes('deprecated with r150+')) {
  const idx = three.indexOf('/**');
  three = 'void 0,\n' + three.slice(idx);
}

const template = fs.readFileSync(path.join(root, 'template.html'), 'utf8');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');

const html = template
  .replace('/*__THREE__*/', () => three)
  .replace('/*__APP__*/', () => app);

fs.writeFileSync(out, html, 'utf8');
console.log('wrote', out, (html.length / 1024).toFixed(1) + 'KB');
