// 將建置結果合併成工具列的單一檔案，並以首頁產生示範頁
const fs = require('fs');

const concat = (pattern, target) => {
  const files = fs.readdirSync('dist').filter(name => pattern.test(name)).sort();
  if (files.length == 0) { throw new Error(`dist 中找不到 ${pattern}，請先執行 npm run build:prod`); }
  fs.writeFileSync(`dist/lib/${target}`, files.map(name => fs.readFileSync(`dist/${name}`, 'utf8')).join(';'));
};

fs.mkdirSync('dist/lib', { recursive: true });
concat(/\.js$/, 'translate-toolbar.js');
concat(/^styles\..*\.css$/, 'translate-toolbar.css');

// 示範頁與首頁共用測試情境，只有載入工具列的方式不同
const replace = (html, from, to) => {
  if (!html.includes(from)) { throw new Error(`src/index.html 中找不到 ${from}`); }
  return html.replace(from, () => to);
};
let demo = fs.readFileSync('src/index.html', 'utf8');
demo = replace(demo, '<base href="/" />', '<base href="./" />');
demo = replace(demo, 'href="favicon.ico"', 'href="../favicon.ico"');
demo = replace(demo, '</head>', `  <link rel="stylesheet" href="translate-toolbar.css" />
    <script src="translate-toolbar.js"></script>
  </head>`);
fs.writeFileSync('dist/lib/demo.html', demo);
