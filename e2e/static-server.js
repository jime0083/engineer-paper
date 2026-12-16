/**
 * e2e/static-server.js
 *
 * build/ ディレクトリを配信するだけの依存なし静的サーバー。
 * Node 標準の http / fs / path のみを使用する（新規ライブラリを追加しないため）。
 *
 * - package.json は "homepage": "/" のためアセットは絶対パス（ルート基準）で参照される。
 *   このサーバーも build/ の内容をそのままルート（/）で配信する
 * - public/images に日本語ファイル名があるため、リクエストパスは decodeURIComponent してから解決する
 * - build/ 外へのパストラバーサルを防ぐ（解決後のパスが build/ 配下であることを確認する）
 * - ディレクトリへのリクエスト（例: /privacy/）は、その中の index.html があれば返す
 *   （npm run build の postbuild で書き出した公開ページの静的HTML。GitHub Pages と同じ挙動）
 * - それ以外の存在しないパスは build/index.html を返す（HashRouter の SPA のため）
 * - /engineer-paper/ 以下だけはリポジトリ直下の redirect/ ディレクトリを配信する
 *   （progress.txt 28.3・problem.txt 問題#16。本番では engineer-paper リポジトリの gh-pages
 *   ブランチ＝ https://jime0083.github.io/engineer-paper/ が転送ページになるため、
 *   ローカルE2Eでも同一オリジンの /engineer-paper/ 配下として redirect/ を配信し再現する）
 *
 * 起動: node e2e/static-server.js [port]
 *       環境変数 PORT でもポート指定可（引数が優先）
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const BUILD_DIR = path.resolve(__dirname, '..', 'build');
const REDIRECT_DIR = path.resolve(__dirname, '..', 'redirect');

const PORT = Number(process.argv[2]) || Number(process.env.PORT) || 4173;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function contentTypeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return MIME_TYPES[ext] || 'application/octet-stream';
}

/**
 * リクエストパスを配信元ディレクトリ配下の実ファイルパスに解決する。
 * 通常は BUILD_DIR、/engineer-paper/ 以下だけは REDIRECT_DIR を基準にする。
 * 配信元ディレクトリの外を指す場合は null を返す（パストラバーサル対策）。
 * 戻り値は { baseDir, resolved }（baseDir は見つからない場合のフォールバック先の判定に使う）。
 */
function resolveRequestedPath(requestUrl) {
  let pathname;
  try {
    pathname = new URL(requestUrl, 'http://localhost').pathname;
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  let baseDir = BUILD_DIR;
  let relativePath = pathname.replace(/^\/+/, '');

  if (pathname === '/engineer-paper' || pathname.startsWith('/engineer-paper/')) {
    baseDir = REDIRECT_DIR;
    relativePath = pathname.replace(/^\/engineer-paper\/?/, '');
  }

  const resolved = path.resolve(baseDir, relativePath);

  const baseDirWithSep = baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep;
  if (resolved !== baseDir && !resolved.startsWith(baseDirWithSep)) {
    return null;
  }

  return { baseDir, resolved };
}

function serveFile(res, filePath) {
  const stream = fs.createReadStream(filePath);
  stream.on('open', () => {
    res.writeHead(200, { 'Content-Type': contentTypeFor(filePath) });
    stream.pipe(res);
  });
  stream.on('error', () => {
    res.writeHead(500);
    res.end('Internal Server Error');
  });
}

function serveIndexFallback(res, baseDir) {
  const indexPath = path.join(baseDir, 'index.html');
  fs.stat(indexPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    serveFile(res, indexPath);
  });
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end('Method Not Allowed');
    return;
  }

  const result = resolveRequestedPath(req.url);
  if (!result) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }
  const { baseDir, resolved } = result;

  fs.stat(resolved, (err, stats) => {
    if (!err && stats.isFile()) {
      serveFile(res, resolved);
      return;
    }

    if (!err && stats.isDirectory()) {
      // ディレクトリの場合は中の index.html を探す（例: /privacy/ → build/privacy/index.html）
      const indexPath = path.join(resolved, 'index.html');
      fs.stat(indexPath, (indexErr, indexStats) => {
        if (!indexErr && indexStats.isFile()) {
          serveFile(res, indexPath);
          return;
        }
        serveIndexFallback(res, baseDir);
      });
      return;
    }

    // 存在しないパスは baseDir の index.html へフォールバック（SPAのbuild/、または redirect/）
    serveIndexFallback(res, baseDir);
  });
});

server.listen(PORT);

module.exports = server;
