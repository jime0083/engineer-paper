import { render, screen } from '@testing-library/react';
import AboutPage from './AboutPage';

/**
 * 運営者情報ページ（/about/）の画面テスト。
 * requirements.md §4-2b・§4-3 / progress.txt 27.3 対応。
 */

// HomePage のヒーローリード文（HomeLeadText）と1文字も違わないことを確認するための期待値。
// HomePage.test.js の EXPECTED_HERO_LEAD_TEXT と同じ文言。
const EXPECTED_SERVICE_OVERVIEW_TEXT =
  '一度作れば ボタン1つで PDF・Word・Excel すべての形式で保存。' +
  '会社や営業ごとに違うフォーマットに合わせて作り直す手間をなくします。' +
  ' 無料・登録不要 転職の営業もありません。';

test('運営者情報の表示項目が仕様（requirements.md §4-2b）どおり', () => {
  render(<AboutPage />);

  expect(screen.getByRole('heading', { level: 1, name: '運営者情報' })).toBeInTheDocument();

  expect(screen.getByText('サービス名')).toBeInTheDocument();
  expect(screen.getByText('スキルシートメーカー')).toBeInTheDocument();

  expect(screen.getByText('運営者')).toBeInTheDocument();
  expect(screen.getByText('jime0083')).toBeInTheDocument();

  expect(screen.getByText('サービス概要')).toBeInTheDocument();
  const overviewTerm = screen.getByText('サービス概要');
  const overviewDesc = overviewTerm.closest('.about-page-item').querySelector('.about-page-desc');
  expect(overviewDesc.textContent).toBe(EXPECTED_SERVICE_OVERVIEW_TEXT);

  expect(screen.getByText('お問い合わせ')).toBeInTheDocument();
  const contactLink = screen.getByRole('link', { name: 'お問い合わせフォーム' });
  expect(contactLink).toHaveAttribute('href', `${process.env.PUBLIC_URL}/contact/`);
});
