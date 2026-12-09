// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * 公開ページ（通常URL表示）と旧ハッシュURL転送のテスト（progress.txt 27.1・27.2・27.3）。
 * - /terms/ /privacy/ /guide/ /about/ /contact/ が通常URLで表示されること
 * - 旧ハッシュURL（#/terms, #/privacy）が通常URLへ転送されること
 * - 入力系（#/step/1）が従来どおり動くこと
 */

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
    await expect(page.getByText('お問い合わせ', { exact: true })).toBeVisible();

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

  test('/contact/ のフォームボタンは別タブ（新しいページ）で開く', async ({ page, context }) => {
    await page.goto('/contact/');

    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('link', { name: 'お問い合わせフォームを開く' }).click(),
    ]);

    // フォームへの実際の送信は行わない。別タブで開かれ、URLがフォームを指していることのみ確認する
    await popup.waitForLoadState('domcontentloaded');
    expect(popup.url()).toContain('docs.google.com/forms/');
    await popup.close();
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
