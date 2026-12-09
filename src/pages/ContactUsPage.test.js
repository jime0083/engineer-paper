import { render, screen } from '@testing-library/react';
import ContactUsPage from './ContactUsPage';

/**
 * 問い合わせページ（/contact/）の画面テスト（フォームURL設定時）。
 * requirements.md §4-2b・§4-3 / progress.txt 27.3 対応。
 * フォームURL未設定時の挙動は ContactUsPage.noFormUrl.test.js で確認する
 * （jest.mock はファイル単位で静的に行う必要があるため、設定値ごとにファイルを分けている）。
 */

const FORM_URL = 'https://docs.google.com/forms/d/e/dummy/viewform';

jest.mock('../config/contactFormConfig', () => ({ CONTACT_FORM_URL: FORM_URL }));

test('説明文と見出しが表示される', () => {
  render(<ContactUsPage />);

  expect(screen.getByRole('heading', { level: 1, name: 'お問い合わせ' })).toBeInTheDocument();
  expect(
    screen.getByText(
      'スキルシートメーカーへのご意見・ご要望・不具合のご報告は、下記のフォームからお送りください。'
    )
  ).toBeInTheDocument();
});

test('フォームURL設定時はボタンが別タブで開く設定で表示される', () => {
  render(<ContactUsPage />);

  const link = screen.getByRole('link', { name: 'お問い合わせフォームを開く' });
  expect(link).toHaveAttribute('href', FORM_URL);
  expect(link).toHaveAttribute('target', '_blank');
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
});
