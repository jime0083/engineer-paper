// @ts-check
const { test, expect } = require('./fixtures');

/**
 * 職務経歴の入力画面（WorkHistoryCard）の E2E テスト。
 * progress.txt 30.2・requirements.md §4b-1 対応。
 *
 * - §4b-1 どおりの項目・順番・文言で表示される（旧「業務概要」は表示されない）
 * - 入力値が保持され、確認済み（OK）→編集で戻っても残る
 * - 375px で崩れない（横スクロールが発生しない）
 */

test.describe('職務経歴カードの入力（概要・担当範囲・業務内容・担当工程）', () => {
  test('§4b-1 どおりの項目・順番・プレースホルダーで表示される', async ({ page }) => {
    await page.goto('/#/step/5');

    const card = page.locator('.work-history-card').first();
    await expect(card).toBeVisible();

    // 並び順（この順でラベルが現れること）
    const labelTexts = await card
      .locator(
        '.text-input-label, .textarea-label, .work-history-card-phases-label'
      )
      .allInnerTexts();

    const normalized = labelTexts.map((t) => t.replace('*', '').trim());
    expect(normalized).toEqual([
      'プロジェクト名',
      '概要',
      '担当範囲',
      '業務内容',
      '担当工程',
      '役割',
      '規模',
      '使用言語',
      'FW・MW・ツール等',
    ]);

    // 旧「業務概要」は表示されない
    await expect(card.getByText('業務概要')).toHaveCount(0);

    // プレースホルダー（承認済みの文言）
    await expect(
      card.getByPlaceholder('プロジェクトの目的や全体像を記入してください')
    ).toBeVisible();
    await expect(card.getByPlaceholder('担当した範囲を記入してください')).toBeVisible();
    await expect(card.getByPlaceholder('担当した業務の内容を記入してください')).toBeVisible();

    // 担当工程の7つの選択肢（チェックボックス・複数選択可）
    // チェックボックスの input はカスタム見た目のため視覚的に隠されている（他の checkbox-input と同様）。
    // ラベルのテキストが見えていることと、input が存在し未チェックであることを確認する
    const phases = ['要件定義', '基本設計', '詳細設計', '実装・単体', '結合テスト', '総合テスト', '保守・運用'];
    for (const phase of phases) {
      await expect(card.getByText(phase, { exact: true })).toBeVisible();
      await expect(card.getByRole('checkbox', { name: phase })).not.toBeChecked();
    }
  });

  test('入力値が保持され、確認済み（OK）→編集で戻っても残る', async ({ page }) => {
    await page.goto('/#/step/5');

    const card = page.locator('.work-history-card').first();

    await card.getByLabel('プロジェクト名', { exact: false }).fill('基幹システム刷新プロジェクト');
    await card.getByLabel('概要', { exact: false }).fill('既存システムの刷新を目的としたプロジェクト');
    await card.getByLabel('担当範囲', { exact: false }).fill('要件定義から結合テストまで');
    await card.getByLabel('業務内容', { exact: false }).fill('要件のヒアリングと基本設計を担当');
    // チェックボックスの input は視覚的に隠されており、ラベル（テキスト部分）のクリックで
    // 対応する input がトグルされる仕組みのため、ラベルのテキストをクリックする
    await card.getByText('要件定義', { exact: true }).click();
    await card.getByText('基本設計', { exact: true }).click();

    // 開始年月（必須）を入れて確認（OK）する
    await card.locator('select[aria-label="年"]').first().selectOption('2023');
    await card.locator('select[aria-label="月"]').first().selectOption('04');
    await card.getByText('在職中', { exact: true }).click();

    await card.getByRole('button', { name: 'OK' }).click();

    // 確認済みになり折りたたまれるので、ヘッダーの展開ボタンで再度開く
    await card.getByRole('button', { name: '展開する' }).click();
    await expect(card.getByRole('button', { name: '編集' })).toBeVisible();

    await expect(card.getByLabel('プロジェクト名', { exact: false })).toHaveValue(
      '基幹システム刷新プロジェクト'
    );
    await expect(card.getByLabel('概要', { exact: false })).toHaveValue(
      '既存システムの刷新を目的としたプロジェクト'
    );
    await expect(card.getByLabel('担当範囲', { exact: false })).toHaveValue(
      '要件定義から結合テストまで'
    );
    await expect(card.getByLabel('業務内容', { exact: false })).toHaveValue(
      '要件のヒアリングと基本設計を担当'
    );
    await expect(card.getByRole('checkbox', { name: '要件定義' })).toBeChecked();
    await expect(card.getByRole('checkbox', { name: '基本設計' })).toBeChecked();
    await expect(card.getByRole('checkbox', { name: '詳細設計' })).not.toBeChecked();
  });

  test('375px で職務経歴カードが横スクロールを起こさない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'Mobile-375', 'このテストは Mobile-375 プロジェクトでのみ実行する');

    await page.goto('/#/step/5');

    const card = page.locator('.work-history-card').first();
    await expect(card).toBeVisible();

    const viewportWidth = testInfo.project.use.viewport?.width ?? page.viewportSize()?.width;
    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(viewportWidth);
  });
});
