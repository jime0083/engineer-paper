// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * 広告枠の非表示化（progress.txt 27.6・problem.txt 問題#16）。
 * 広告コード未設定（src/config/adConfig.js の AD_ENABLED=false）の間は、
 * 左右・下の空の広告枠（AdPlaceholder／.ad-placeholder）をDOMに出さないことを確認する。
 * MainLayout（トップ・入力ステップ・完了・プレビュー）・PublicLayout（/guide/ /terms/ 等）・
 * SkillSheetGuide（入力ステップ下部のガイド）の3つの呼び出し元をそれぞれ1ページ以上で確認する。
 */
const PAGES_WITHOUT_ADS = [
  '/',
  '/#/step/1',
  '/#/step/10',
  '/#/preview',
  '/guide/',
  '/terms/',
];

test.describe('広告枠（空枠）の非表示化', () => {
  for (const path of PAGES_WITHOUT_ADS) {
    test(`${path} に広告枠（.ad-placeholder）が描画されない`, async ({ page }) => {
      await page.goto(path);

      await expect(page.locator('.ad-placeholder')).toHaveCount(0);
      await expect(page.getByText('広告', { exact: true })).toHaveCount(0);
    });
  }
});
