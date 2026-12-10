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
 *
 * 起動: node e2e/static-server.js [port]
 *       環境変数 PORT でもポート指定可（引数が優先）
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const BUILD_DIR = path.resolve(__dirname, '..', 'build');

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
 * リクエストパスを build/ 配下の実ファイルパスに解決する。
 * build/ の外を指す場合は null を返す（パストラバーサル対策）。
 */
function resolveRequestedPath(requestUrl) {
  let pathname;
  try {
    pathname = new URL(requestUrl, 'http://localhost').pathname;
    pathname = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  // 先頭の "/" を取り除き、BUILD_DIR からの相対パスとして結合する
  const relativePath = pathname.replace(/^\/+/, '');
  const resolved = path.resolve(BUILD_DIR, relativePath);

  const buildDirWithSep = BUILD_DIR.endsWith(path.sep) ? BUILD_DIR : BUILD_DIR + path.sep;
  if (resolved !== BUILD_DIR && !resolved.startsWith(buildDirWithSep)) {
    return null;
  }

  return resolved;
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

function serveIndexFallback(res) {
  const indexPath = path.join(BUILD_DIR, 'index.html');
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

  const resolved = resolveRequestedPath(req.url);
  if (!resolved) {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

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
        serveIndexFallback(res);
      });
      return;
    }

    // 存在しないパスは build/index.html へフォールバック（SPA）
    serveIndexFallback(res);
  });
});

server.listen(PORT);

module.exports = server;
