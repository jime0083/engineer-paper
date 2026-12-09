// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * 公開ページ（通常URL表示）と旧ハッシュURL転送のテスト（progress.txt 27.1）。
 * - /terms/ /privacy/ が通常URLで表示されること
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
