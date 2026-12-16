// @ts-check
const { test, expect } = require('./fixtures');

/**
 * 旧URL転送ページ（redirect/index.html。engineer-paper リポジトリの gh-pages ブランチに
 * 単独で配置する。npm run deploy:redirect で公開）の転送動作を確認する
 * （progress.txt 28.3・problem.txt 問題#16）。
 *
 * ローカルE2Eでは e2e/static-server.js が同一オリジンの /engineer-paper/ 配下で redirect/ を
 * 配信している（本番の https://jime0083.github.io/engineer-paper/ に相当）。転送先
 * （https://jime0083.github.io/）は fixtures.js の context.route により実際にはリクエストされず
 * 空応答になるが、ブラウザのナビゲーション先（page.url()）はそのまま変わるため、
 * 要求されたURLが仕様どおりか（#以降のハッシュを引き継いでいるか）を確認する。
 */
test.describe('旧URL転送ページ（/engineer-paper/）', () => {
  test('/engineer-paper/ を開くと新URLへ転送される', async ({ page }) => {
    // 転送先は別オリジンのため、goto() 自体は navigation の過程でエラーになる場合がある。
    // 最終的な遷移先は waitForURL で確認する。
    await page.goto('/engineer-paper/').catch(() => {});
    await page.waitForURL('https://jime0083.github.io/**', { timeout: 5000 });

    expect(page.url()).toBe('https://jime0083.github.io/');
  });

  test('/engineer-paper/#/step/1 を開くとハッシュを引き継いで新URLへ転送される', async ({ page }) => {
    await page.goto('/engineer-paper/#/step/1').catch(() => {});
    await page.waitForURL('https://jime0083.github.io/**', { timeout: 5000 });

    expect(page.url()).toBe('https://jime0083.github.io/#/step/1');
  });
});

test.describe('旧URL転送ページの静的HTML（JavaScriptが動かない場合の備え）', () => {
  test('canonical・meta refresh・新URLへのリンクが静的HTMLに含まれる', async ({ request }) => {
    // request fixture は JavaScript を実行しない取得（転送スクリプト実行前のHTMLそのもの）
    const response = await request.get('/engineer-paper/');
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain('<title>スキルシートメーカー</title>');
    expect(body).toContain('<link rel="canonical" href="https://jime0083.github.io/" />');
    expect(body).toContain(
      '<meta http-equiv="refresh" content="0;url=https://jime0083.github.io/" />'
    );
    expect(body).toContain('>https://jime0083.github.io/<');
  });
});
