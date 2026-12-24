import fs from 'fs';
import path from 'path';
import { render, screen } from '@testing-library/react';
import GuidePage from './GuidePage';

/**
 * 書き方ページ（/guide/）の画面テスト。
 * requirements.md §4-2（2026-12-24追加）・problem.txt 問題#32・progress.txt 29.1b 対応。
 *
 * docs/content/guide-work-history.md の「職務経歴の書き方」の文章（## 見出し以降。
 * 先頭の「#」で始まる2行はユーザー承認メモのコメント行であり表示対象ではない）を、
 * 見出し記号（#）・箇条書き記号（-）を除いた上で、表示テキストと1文字も違わないことを確認する。
 */

function readExpectedWorkHistoryGuideText() {
  const mdPath = path.join(__dirname, '../../docs/content/guide-work-history.md');
  const raw = fs.readFileSync(mdPath, 'utf8');

  return raw
    .split('\n')
    .filter((line) => line.trim() !== '')
    // 先頭2行（コメント行。「# 」で始まり、見出し「## 」「### 」とは異なる）は表示対象ではない
    .filter((line) => !/^#\s/.test(line))
    .map((line) => line.replace(/^#{2,3}\s*/, '').replace(/^-\s*/, ''))
    .join('');
}

describe('書き方ページ（/guide/）', () => {
  test('既存のガイド見出しが表示される', () => {
    render(<GuidePage />);

    expect(screen.getByRole('heading', { level: 1, name: 'スキルシートの書き方' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'スキルシートとは？' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '書き方のコツ' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'よくある質問' })).toBeInTheDocument();
  });

  test('「職務経歴の書き方」が「よくある質問」の前に、承認された文章どおりに表示される', () => {
    render(<GuidePage />);

    const workHistoryHeading = screen.getByRole('heading', { name: '職務経歴の書き方' });
    expect(workHistoryHeading).toBeInTheDocument();

    // 表示順（書き方のコツ → 職務経歴の書き方 → よくある質問）を見出しの出現順で確認する
    const headings = screen.getAllByRole('heading').map((heading) => heading.textContent);
    const tipsIndex = headings.indexOf('書き方のコツ');
    const workHistoryIndex = headings.indexOf('職務経歴の書き方');
    const faqIndex = headings.indexOf('よくある質問');
    expect(tipsIndex).toBeGreaterThanOrEqual(0);
    expect(workHistoryIndex).toBeGreaterThan(tipsIndex);
    expect(faqIndex).toBeGreaterThan(workHistoryIndex);

    const section = workHistoryHeading.closest('.guide-section');
    expect(section.textContent).toBe(readExpectedWorkHistoryGuideText());

    // 担当工程の7つの工程がリスト表示されていることを確認する
    const processHeading = screen.getByRole('heading', { name: '担当工程の選び方' });
    const processList = processHeading.parentElement.querySelector('ul');
    expect(processList.querySelectorAll('li')).toHaveLength(7);
    expect(processList.textContent).toContain('要件定義：お客様の要望を聞き取り、システムに必要な機能を決める工程');
    expect(processList.textContent).toContain('保守・運用：リリース後に、不具合の修正や改善を行う工程');
  });

  test('入力ステップ下のガイド（showWorkHistoryGuideを渡さない既定表示）には職務経歴の書き方を出さない', () => {
    // GuidePage 以外（MainLayout）からの呼び出しと同じ既定値での表示を、
    // 直接 SkillSheetGuide を使って確認する（完了条件3: 入力ステップ下の表示は変えない）
    // eslint-disable-next-line global-require
    const SkillSheetGuide = require('../components/common/SkillSheetGuide').default;
    render(<SkillSheetGuide />);

    expect(screen.queryByRole('heading', { name: '職務経歴の書き方' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'よくある質問' })).toBeInTheDocument();
  });
});
