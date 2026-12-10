/**
 * scripts/prerender.js
 *
 * npm run build 後（postbuild）に実行する。公開ページ（/、/guide/、/about/、/contact/、/terms/、/privacy/）を
 * Playwright（Chromium）で実際に描画し、その結果の HTML を build/<path>/index.html として保存する。
 * これにより、JavaScript を実行しない取得（検索エンジンのクローラ等）でも本文・title・description が読める
 * 静的HTMLになる（requirements.md §4-2・problem.txt 問題#16・progress.txt 27.5）。
 *
 * - 新しいライブラリは追加しない。Node標準の http / fs / path / net と、導入済みの @playwright/test の
 *   chromium のみを使用する
 * - build/ の配信は e2e/static-server.js を流用する（空いているポートで一時的に起動する）
 * - 書き出すページの一覧は src/config/publicPages.js から読み取り、二重管理にしない
 *   （publicPages.js は ESM のため node から直接 require できない。PUBLIC_PAGES 配列の
 *   `path: '...'` の文字列リテラルのみを正規表現で読み取る）
 * - AdSense 等の外部スクリプトは描画中にブロックする（同一オリジン以外のリクエストは全て中止する）。
 *   これにより、保存したHTMLに外部スクリプトが足した要素（ins・iframe等）が入らないようにする
 * - 一時サーバー・ブラウザは成功しても失敗しても必ず停止する
 * - 失敗したら process.exitCode = 1 にして npm run build 自体を失敗させる
 *   （壊れた・空のHTMLのまま npm run deploy されないようにするため）
 */

const fs = require('fs');
const path = require('path');
const net = require('net');

const ROOT_DIR = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const PUBLIC_PAGES_CONFIG_PATH = path.join(ROOT_DIR, 'src', 'config', 'publicPages.js');
const STATIC_SERVER_PATH = path.join(ROOT_DIR, 'e2e', 'static-server.js');

/**
 * src/config/publicPages.js の PUBLIC_PAGES 配列から、公開ページのパス一覧を取り出す。
 * トップページ（/）は PUBLIC_PAGES には含まれない（App.js が HashRouter 内で表示するため）ので、
 * 呼び出し側で先頭に追加する。
 */
function readPublicPagePaths() {
  const source = fs.readFileSync(PUBLIC_PAGES_CONFIG_PATH, 'utf8');
  const paths = [...source.matchAll(/path:\s*'([^']+)'/g)].map((match) => match[1]);

  if (paths.length === 0) {
    throw new Error(
      `${PUBLIC_PAGES_CONFIG_PATH} から公開ページのパスを取得できませんでした。` +
        'PUBLIC_PAGES の記述形式（path: \'...\'）が変わっていないか確認してください。'
    );
  }

  return paths;
}

function buildPageList() {
  return ['/', ...readPublicPagePaths()];
}

/** pagePath（例: '/', '/guide'）から、保存先の index.html の絶対パスを決める。 */
function outputPathFor(pagePath) {
  if (pagePath === '/') {
    return path.join(BUILD_DIR, 'index.html');
  }
  const trimmed = pagePath.replace(/^\/+/, '').replace(/\/+$/, '');
  return path.join(BUILD_DIR, trimmed, 'index.html');
}

/** pagePath から、サーバーに実際にアクセスするURLを決める（末尾スラッシュ付き）。 */
function urlFor(baseOrigin, pagePath) {
  return pagePath === '/' ? `${baseOrigin}/` : `${baseOrigin}${pagePath}/`;
}

/** 空いているポートを1つ確保する（OSに割り振らせてから即座に解放する）。 */
function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

/** e2e/static-server.js を指定ポートで起動する（requireの副作用でlistenされる）。 */
function startStaticServer(port) {
  return new Promise((resolve, reject) => {
    process.env.PORT = String(port);
    delete require.cache[STATIC_SERVER_PATH];

    let server;
    try {
      // eslint-disable-next-line global-require, import/no-dynamic-require
      server = require(STATIC_SERVER_PATH);
    } catch (err) {
      reject(err);
      return;
    }

    server.once('listening', () => resolve(server));
    server.once('error', reject);
  });
}

function stopStaticServer(server) {
  return new Promise((resolve) => {
    if (!server || !server.listening) {
      resolve();
      return;
    }
    server.close(() => resolve());
  });
}

/** Playwright の Chromium を起動する。ブラウザが無い環境では分かりやすいメッセージで失敗させる。 */
async function launchBrowserOrThrow() {
  let chromium;
  try {
    ({ chromium } = require('@playwright/test'));
  } catch (err) {
    throw new Error(
      '@playwright/test を読み込めませんでした。`npm install` を実行してください。\n' + String(err)
    );
  }

  try {
    return await chromium.launch();
  } catch (err) {
    throw new Error(
      'Playwright の Chromium ブラウザを起動できませんでした。' +
        '`npx playwright install chromium` でブラウザをインストールしてから再実行してください。\n' +
        String(err && err.message ? err.message : err)
    );
  }
}

/** 1ページ分を描画して build/<path>/index.html に保存する。 */
async function renderAndSave(context, baseOrigin, pagePath) {
  const page = await context.newPage();
  try {
    const url = urlFor(baseOrigin, pagePath);
    await page.goto(url, { waitUntil: 'networkidle' });

    const html = await page.content();
    const outputPath = outputPathFor(pagePath);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, html, 'utf8');

    return { pagePath, outputPath };
  } finally {
    await page.close();
  }
}

async function main() {
  if (!fs.existsSync(BUILD_DIR)) {
    throw new Error(`${BUILD_DIR} が見つかりません。先に npm run build を実行してください。`);
  }

  const pages = buildPageList();

  let server;
  let browser;
  try {
    const port = await getFreePort();
    server = await startStaticServer(port);

    browser = await launchBrowserOrThrow();
    const baseOrigin = `http://127.0.0.1:${port}`;

    const context = await browser.newContext();
    // 同一オリジン以外へのリクエスト（AdSense等の外部スクリプト）は描画中はすべて中止する。
    // 保存したHTMLに、外部スクリプトが足した要素（ins・iframe等）が入らないようにするため
    // （index.html に元から書かれているスクリプトタグそのものは残ってよい）
    await context.route('**/*', (route) => {
      if (route.request().url().startsWith(baseOrigin)) {
        route.continue();
      } else {
        route.abort();
      }
    });

    const results = [];
    for (const pagePath of pages) {
      // eslint-disable-next-line no-await-in-loop
      results.push(await renderAndSave(context, baseOrigin, pagePath));
    }

    console.log(
      `[prerender] ${results.length} ページを書き出しました:\n` +
        results.map((r) => `  ${r.pagePath} -> ${path.relative(ROOT_DIR, r.outputPath)}`).join('\n')
    );
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    await stopStaticServer(server);
  }
}

main().catch((err) => {
  console.error('[prerender] 失敗しました。');
  console.error(err && err.stack ? err.stack : err);
  process.exitCode = 1;
});
