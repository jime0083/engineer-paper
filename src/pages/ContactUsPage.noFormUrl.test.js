import { render, screen } from '@testing-library/react';
import ContactUsPage from './ContactUsPage';

/**
 * 問い合わせページ（/contact/）の画面テスト（フォームURL未設定時）。
 * requirements.md §4-2・§4-3「フォームURL未設定時はボタンを表示しない」を確認する。
 */

jest.mock('../config/contactFormConfig', () => ({ CONTACT_FORM_URL: '' }));

test('フォームURL未設定（空文字）時はボタンが表示されない', () => {
  render(<ContactUsPage />);

  expect(
    screen.queryByRole('link', { name: 'お問い合わせフォームを開く' })
  ).not.toBeInTheDocument();
  expect(screen.getByRole('heading', { level: 1, name: 'お問い合わせ' })).toBeInTheDocument();
});
