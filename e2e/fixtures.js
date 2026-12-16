// @ts-check
const base = require('@playwright/test');

/**
 * 全スペック共通のテスト拡張（progress.txt 27.7・problem.txt 問題#30）。
 *
 * ローカルビルドをE2Eで開くと、public/index.html に書かれた AdSense のスクリプトタグ
 * （ca-pub-2574956124078440）が実際にGoogleの広告ネットワークへリクエストしてしまう。
 * AdSenseは審査中のため、テスト環境からの広告リクエストを発生させたくない。
 *
 * ここでは context（ブラウザコンテキスト）に route を仕込み、テスト用の静的サーバー
 * （baseURL＝同じオリジン）以外へのリクエストは、実際のネットワークには送らず
 * 空の応答で即終了（fulfill）する。page フィクスチャは内部でこの context フィクスチャを
 * 使って1つのページを開くため、page を使うテストにもそのまま効く。
 *
 * route.abort() ではなく route.fulfill() を使うのは、abort() だと Chromium が
 * コンソールに "Failed to load resource: net::ERR_FAILED" という error ログを出し、
 * 既存テストの「コンソールエラーが無いこと」の検査（page.on('console', ...)）を
 * 意図せず壊してしまうため。空応答であれば実際の外部通信は発生せず、かつ
 * コンソールエラーにもならない。
 *
 * 例外: e2e/public-pages.spec.js の「お問い合わせフォームボタンは別タブで開く」テストは、
 * 別タブ（Googleフォーム）に実際に遷移してURLを確認する必要があるテストのため、
 * この拡張を使わず素の @playwright/test を使っている（該当ファイル内にコメントあり）。
 * フォームへの実際の送信（submit）は行っていない。
 */
const test = base.test.extend({
  context: async ({ context, baseURL }, use) => {
    await context.route('**/*', (route) => {
      const url = route.request().url();
      if (baseURL && url.startsWith(baseURL)) {
        route.continue();
        return;
      }
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    });
    await use(context);
  },
});

module.exports = { test, expect: base.expect };
