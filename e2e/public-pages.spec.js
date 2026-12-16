// @ts-check
const { test, expect } = require('./fixtures');
// 「お問い合わせフォームボタンは別タブで開く」テストだけは例外として素の @playwright/test を使う
// （progress.txt 27.7・problem.txt 問題#30。理由は該当テストのコメント参照）
const rawPlaywright = require('@playwright/test');

/**
 * 公開ページ（通常URL表示）と旧ハッシュURL転送のテスト（progress.txt 27.1・27.2・27.3）。
 * - /terms/ /privacy/ /guide/ /about/ /contact/ が通常URLで表示されること
 * - 旧ハッシュURL（#/terms, #/privacy）が通常URLへ転送されること
 * - 入力系（#/step/1）が従来どおり動くこと
 */

/**
 * 公開ページの title / meta description（requirements.md §4-2b・progress.txt 27.3b）。
 */
const EXPECTED_TITLES_AND_DESCRIPTIONS = [
  {
    path: '/',
    title: 'スキルシートメーカー | エンジニア向けスキルシート作成ツール',
    description:
      'エンジニア向けスキルシートを無料・登録不要で作成。ボタン1つでPDF・Word・Excelの3形式で保存できます。',
  },
  {
    path: '/guide/',
    title: 'スキルシートの書き方 | スキルシートメーカー',
    description: 'エンジニア向けスキルシートの書き方のコツと、よくある質問をまとめています。',
  },
  {
    path: '/about/',
    title: '運営者情報 | スキルシートメーカー',
    description: 'スキルシートメーカーの運営者情報です。',
  },
  {
    path: '/contact/',
    title: 'お問い合わせ | スキルシートメーカー',
    description: 'スキルシートメーカーへのお問い合わせを受け付けています。',
  },
  {
    path: '/terms/',
    title: '利用規約 | スキルシートメーカー',
    description: 'スキルシートメーカーの利用規約です。',
  },
  {
    path: '/privacy/',
    title: 'プライバシーポリシー | スキルシートメーカー',
    description: 'スキルシートメーカーのプライバシーポリシーです。',
  },
];

test.describe('公開ページの title / meta description', () => {
  for (const { path, title, description } of EXPECTED_TITLES_AND_DESCRIPTIONS) {
    test(`${path} の title と description が仕様どおり`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveTitle(title);

      const content = await page
        .locator('meta[name="description"]')
        .getAttribute('content');
      expect(content).toBe(description);
    });
  }
});

test.describe('公開ページ（利用規約・プライバシーポリシー）', () => {
  test('/terms/ が通常URLで表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.goto('/terms/');

    await expect(page.locator('h1')).toHaveText('利用規約');
    await expect(page.locator('.legal-page')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('/privacy/ が通常URLで表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.goto('/privacy/');

    await expect(page.locator('h1')).toHaveText('プライバシーポリシー');
    await expect(page.locator('.legal-page')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('旧ハッシュURL #/terms は /terms/ へ転送される', async ({ page }) => {
    await page.goto('/#/terms');

    await page.waitForURL((url) => url.pathname === '/terms/');
    await expect(page.locator('h1')).toHaveText('利用規約');
  });

  test('旧ハッシュURL #/privacy は /privacy/ へ転送される', async ({ page }) => {
    await page.goto('/#/privacy');

    await page.waitForURL((url) => url.pathname === '/privacy/');
    await expect(page.locator('h1')).toHaveText('プライバシーポリシー');
  });

  test('トップページから新規作成で #/step/1 へ進める', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: '無料でスキルシートを作成' }).first().click();

    await page.waitForURL((url) => url.hash === '#/step/1');
  });
});

test.describe('公開ページ（書き方ガイド /guide/）', () => {
  test('/guide/ に既存ガイド・FAQが表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/guide/');

    await expect(page.locator('h1')).toHaveText('スキルシートの書き方');
    // 内部の見出し（h2）は重複を避けて非表示にしているため h1 のみが「スキルシートの書き方」
    await expect(page.locator('h2', { hasText: 'スキルシートの書き方' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'スキルシートとは？' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '書き方のコツ' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'よくある質問' })).toBeVisible();
    await expect(page.getByText('Q. スキルシートと職務経歴書の違いは？')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('/guide/ の作成CTAで #/step/1 へ進む', async ({ page }) => {
    await page.goto('/guide/');

    await page.getByRole('link', { name: '無料でスキルシートを作成' }).click();

    await page.waitForURL((url) => url.hash === '#/step/1');
    // 公開ページからの遷移は通常のページ読み込み（フルリロード）のため、入力データは初期状態
    await expect(page.getByLabel('姓')).toHaveValue('');
  });

  test('/guide/ は375pxで横スクロールが発生しない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await page.goto('/guide/');

    await expect(page.locator('h1')).toBeVisible();

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

test.describe('公開ページ（運営者情報 /about/）', () => {
  test('/about/ に表示項目（requirements.md §4-2b）が表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/about/');

    await expect(page.locator('h1')).toHaveText('運営者情報');
    await expect(page.getByText('サービス名')).toBeVisible();
    await expect(page.getByText('スキルシートメーカー').first()).toBeVisible();
    await expect(page.getByText('運営者', { exact: true })).toBeVisible();
    await expect(page.getByText('jime0083')).toBeVisible();
    await expect(page.getByText('サービス概要')).toBeVisible();
    // 「お問い合わせ」はフッターのリンク文字（progress.txt 27.4）とも一致するため、
    // 本文の定義リスト項目（dt要素）に絞って特定する
    await expect(page.locator('dt', { hasText: 'お問い合わせ' })).toBeVisible();

    const contactLink = page.getByRole('link', { name: 'お問い合わせフォーム' });
    await expect(contactLink).toHaveAttribute('href', '/contact/');

    expect(errors).toEqual([]);
  });

  test('/about/ の「お問い合わせフォーム」から /contact/ へ進める', async ({ page }) => {
    await page.goto('/about/');

    await page.getByRole('link', { name: 'お問い合わせフォーム' }).click();

    await page.waitForURL((url) => url.pathname === '/contact/');
    await expect(page.locator('h1')).toHaveText('お問い合わせ');
  });

  test('/about/ は375pxで横スクロールが発生しない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await page.goto('/about/');

    await expect(page.locator('h1')).toBeVisible();

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

test.describe('公開ページ（問い合わせ /contact/）', () => {
  test('/contact/ に説明文とフォームボタンが表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    await page.goto('/contact/');

    await expect(page.locator('h1')).toHaveText('お問い合わせ');
    await expect(
      page.getByText(
        'スキルシートメーカーへのご意見・ご要望・不具合のご報告は、下記のフォームからお送りください。'
      )
    ).toBeVisible();

    const formButton = page.getByRole('link', { name: 'お問い合わせフォームを開く' });
    await expect(formButton).toBeVisible();
    await expect(formButton).toHaveAttribute('target', '_blank');
    await expect(formButton).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(formButton).toHaveAttribute(
      'href',
      'https://docs.google.com/forms/d/e/1FAIpQLSeKL4OqoBMbmy6VhMylu8LiSg5bjbmZNYIoXDniSIyhSRqHyQ/viewform?usp=publish-editor'
    );

    expect(errors).toEqual([]);
  });

  test('/contact/ は375pxで横スクロールが発生しない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await page.goto('/contact/');

    await expect(page.locator('h1')).toBeVisible();

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});

// 例外（progress.txt 27.7・problem.txt 問題#30）: このテストだけは別タブで実際に
// Googleフォームへ遷移してURLを確認する必要がある。e2e/fixtures.js の拡張（同一オリジン
// 以外のリクエストを全て止める）は使わず、素の @playwright/test を使ったうえで、
// このテスト専用の route を敷く。
//   - 許可するのは「Googleフォームの画面（docs.google.com/forms/配下）への最上位ナビゲーション
//     （resourceType: document）」のみ。フォームのURLを確認するために実際に遷移先へ到達する
//     必要があるため
//   - それ以外（/contact/ ページ自身が読み込む AdSense 等の外部スクリプトや、フォーム画面が
//     読み込むCSS・画像・フォント等のサブリソース）は、他のテストと同様に空応答で止める。
//     フォーム画面を見た目まで正しく表示する必要はなく、URLの確認のみが目的のため
//   - フォームへの実際の送信（submit）は行わない
rawPlaywright.test.describe('公開ページ（問い合わせ /contact/・外部URL遷移の確認）', () => {
  rawPlaywright.test('/contact/ のフォームボタンは別タブ（新しいページ）で開く', async ({
    page,
    context,
    baseURL,
  }) => {
    const GOOGLE_FORMS_PREFIX = 'https://docs.google.com/forms/';

    await context.route('**/*', (route) => {
      const request = route.request();
      const url = request.url();
      const isSameOrigin = baseURL && url.startsWith(baseURL);
      const isFormsNavigation = request.isNavigationRequest() && url.startsWith(GOOGLE_FORMS_PREFIX);
      if (isSameOrigin || isFormsNavigation) {
        route.continue();
        return;
      }
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    });

    await page.goto('/contact/');

    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'お問い合わせフォームを開く' }).click(),
    ]);

    // フォームへの実際の送信は行わない。別タブで開かれ、URLがフォームを指していることのみ確認する
    await popup.waitForLoadState('domcontentloaded');
    rawPlaywright.expect(popup.url()).toContain('docs.google.com/forms/');
    await popup.close();
  });
});

/**
 * フッターの導線（progress.txt 27.4）。
 * 1段目: 書き方ガイド | 運営者情報 | お問い合わせ（新設）
 * 2段目: 利用規約 | プライバシーポリシー（既存）
 * フッターは全ページ共通（トップ・入力ステップ・各公開ページ）のため、
 * 複数の起点ページから5つのリンクで正しいページへ到達できることを確認する。
 */
const FOOTER_LINKS = [
  { name: '書き方ガイド', href: '/guide/', expectedH1: 'スキルシートの書き方' },
  { name: '運営者情報', href: '/about/', expectedH1: '運営者情報' },
  { name: 'お問い合わせ', href: '/contact/', expectedH1: 'お問い合わせ' },
  { name: '利用規約', href: '/terms/', expectedH1: '利用規約' },
  { name: 'プライバシーポリシー', href: '/privacy/', expectedH1: 'プライバシーポリシー' },
];

const FOOTER_SOURCE_PAGES = ['/', '/#/step/1', '/guide/', '/about/', '/contact/', '/terms/', '/privacy/'];

test.describe('フッターの導線（書き方ガイド・運営者情報・お問い合わせ・利用規約・プライバシーポリシー）', () => {
  for (const sourcePath of FOOTER_SOURCE_PAGES) {
    test(`${sourcePath} のフッターに5つのリンクが正しい宛先で表示される`, async ({ page }) => {
      await page.goto(sourcePath);

      for (const { name, href } of FOOTER_LINKS) {
        await expect(page.getByRole('link', { name, exact: true })).toHaveAttribute('href', href);
      }
    });
  }

  for (const { name, href, expectedH1 } of FOOTER_LINKS) {
    test(`トップページのフッターの「${name}」から ${href} へ到達できる`, async ({ page }) => {
      await page.goto('/');

      await page.getByRole('link', { name, exact: true }).click();

      await page.waitForURL((url) => url.pathname === href);
      await expect(page.locator('h1')).toHaveText(expectedH1);
    });
  }

  test('#/step/1 のフッターの「書き方ガイド」から /guide/ へ到達できる', async ({ page }) => {
    await page.goto('/#/step/1');

    await page.getByRole('link', { name: '書き方ガイド', exact: true }).click();

    await page.waitForURL((url) => url.pathname === '/guide/');
    await expect(page.locator('h1')).toHaveText('スキルシートの書き方');
  });
});

test.describe('sitemap.xml / robots.txt（progress.txt 27.4）', () => {
  test('sitemap.xml が6つの公開URLを含むXMLとして取得できる', async ({ request }) => {
    const response = await request.get('/sitemap.xml');
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body.startsWith('<?xml')).toBe(true);
    expect(body).toContain('<urlset');

    for (const path of ['', 'guide/', 'about/', 'contact/', 'terms/', 'privacy/']) {
      expect(body).toContain(`<loc>https://jime0083.github.io/${path}</loc>`);
    }
  });

  test('robots.txt に Sitemap の行がある', async ({ request }) => {
    const response = await request.get('/robots.txt');
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toContain('Sitemap: https://jime0083.github.io/sitemap.xml');
  });

  test('ads.txt が AdSense 管理画面の推奨行と一致する（progress.txt 28.2・problem.txt 問題#16）', async ({
    request,
  }) => {
    const response = await request.get('/ads.txt');
    expect(response.status()).toBe(200);

    const body = await response.text();
    expect(body).toBe('google.com, pub-2574956124078440, DIRECT, f08c47fec0942fa0\n');
  });
});

/**
 * 公開ページの静的HTML書き出し（progress.txt 27.5・problem.txt 問題#16）。
 * npm run build の postbuild（scripts/prerender.js）で書き出された build/<path>/index.html を、
 * request fixture（JavaScriptを実行しない取得。検索エンジンのクローラ等と同じ条件）で取得し、
 * title・meta description・本文テキストがHTMLに直接含まれていることを確認する。
 */
const STATIC_HTML_CHECKS = [
  { path: '/', bodyMarkers: ['スキルシートの', '面倒くさいから解放'] },
  { path: '/guide/', bodyMarkers: ['スキルシートの書き方', 'スキルシートとは？'] },
  { path: '/about/', bodyMarkers: ['運営者情報', 'jime0083'] },
  { path: '/contact/', bodyMarkers: ['お問い合わせ', 'お問い合わせフォームを開く'] },
  { path: '/terms/', bodyMarkers: ['利用規約', '第1条'] },
  { path: '/privacy/', bodyMarkers: ['プライバシーポリシー'] },
];

test.describe('公開ページの静的HTML書き出し（JSを実行しない取得・progress.txt 27.5）', () => {
  for (const { path, bodyMarkers } of STATIC_HTML_CHECKS) {
    const expected = EXPECTED_TITLES_AND_DESCRIPTIONS.find((item) => item.path === path);

    test(`${path} の静的HTMLに本文・title・descriptionが含まれる`, async ({ request }) => {
      const response = await request.get(path);
      expect(response.status()).toBe(200);

      const body = await response.text();

      // title・meta description（requirements.md §4-2b）がJS実行前のHTMLに直接入っている
      expect(body).toContain(`<title>${expected.title}</title>`);
      expect(body).toContain(`content="${expected.description}"`);

      for (const marker of bodyMarkers) {
        expect(body).toContain(marker);
      }

      // AdSense 等の外部スクリプトが実行時に足す要素（ins・iframe）は含まれない
      // （index.html に元から書かれているスクリプトタグそのものは対象外）
      expect(body).not.toMatch(/<ins[\s>]/);
      expect(body).not.toMatch(/<iframe[\s>]/);
    });
  }
});
