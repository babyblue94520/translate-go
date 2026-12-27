// 將建置結果合併成工具列的單一檔案，並複製示範頁
const fs = require('fs');

const concat = (pattern, target) => {
  const files = fs.readdirSync('dist').filter(name => pattern.test(name)).sort();
  if (files.length == 0) { throw new Error(`dist 中找不到 ${pattern}，請先執行 npm run build:prod`); }
  fs.writeFileSync(`dist/lib/${target}`, files.map(name => fs.readFileSync(`dist/${name}`, 'utf8')).join(';'));
};

fs.mkdirSync('dist/lib', { recursive: true });
concat(/\.js$/, 'translate-toolbar.js');
concat(/^styles\..*\.css$/, 'translate-toolbar.css');
fs.copyFileSync('src/demo.html', 'dist/lib/demo.html');
