// @ts-check
const { test, expect } = require('./fixtures');

/**
 * プライバシーポリシー（/privacy/）の AdSense 必須記載のE2Eテスト。
 * progress.txt 29.1d・problem.txt 問題#33 対応。
 *
 * AdSense のプライバシーポリシー要件
 * （https://support.google.com/adsense/answer/1348695 ）が求める
 * 「第三者配信事業者が過去のアクセス情報に基づいて広告を配信すること」の文言が
 * 1文字も変わらずに本番相当のビルド（ローカル静的サーバー）で表示されることを確認する。
 */

const EXPECTED_ADSENSE_TEXT =
  '本サービスでは、広告配信のためにGoogle AdSenseを使用しています。' +
  'Google AdSenseは、Cookieを使用してユーザーの興味に基づいた広告を表示します。' +
  'Google などの第三者配信事業者は Cookie を使用して、' +
  'ユーザーが本サービスや他のウェブサイトに過去にアクセスした際の情報に基づいて広告を配信します。';

test.describe('プライバシーポリシーの AdSense 必須記載', () => {
  test('/privacy/ の4.2 Google AdSenseに第三者配信事業者の記載が表示される', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.goto('/privacy/');

    await expect(page.getByRole('heading', { level: 3, name: '4.2 Google AdSense' })).toBeVisible();

    const adsenseParagraph = page
      .getByRole('heading', { level: 3, name: '4.2 Google AdSense' })
      .locator('xpath=following-sibling::p[1]');
    await expect(adsenseParagraph).toHaveText(EXPECTED_ADSENSE_TEXT);

    await expect(page.locator('.legal-updated')).toHaveText('最終更新日: 2026年12月24日');
    expect(errors).toEqual([]);
  });
});
