import { render, screen } from '@testing-library/react';
import PrivacyPage from './PrivacyPage';

/**
 * プライバシーポリシーページ（/privacy/）の画面テスト。
 * requirements.md §4-2・progress.txt 29.1d（problem.txt 問題#33）対応。
 *
 * AdSense の必須記載（第三者配信事業者が過去のアクセス情報に基づいて広告を配信すること）が
 * 文言どおりに表示されること、最終更新日が更新されていることを確認する。
 */

const EXPECTED_ADSENSE_TEXT =
  '本サービスでは、広告配信のためにGoogle AdSenseを使用しています。' +
  'Google AdSenseは、Cookieを使用してユーザーの興味に基づいた広告を表示します。' +
  'Google などの第三者配信事業者は Cookie を使用して、' +
  'ユーザーが本サービスや他のウェブサイトに過去にアクセスした際の情報に基づいて広告を配信します。';

test('4.2 Google AdSense に第三者配信事業者の必須記載が追加されている', () => {
  render(<PrivacyPage />);

  expect(screen.getByRole('heading', { level: 3, name: '4.2 Google AdSense' })).toBeInTheDocument();
  expect(screen.getByText(EXPECTED_ADSENSE_TEXT)).toBeInTheDocument();
});

test('最終更新日が2026年12月24日に更新されている', () => {
  render(<PrivacyPage />);

  expect(screen.getByText('最終更新日: 2026年12月24日')).toBeInTheDocument();
});
