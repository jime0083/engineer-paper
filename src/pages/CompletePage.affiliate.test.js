import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FormProvider } from '../context/FormContext';
import CompletePage from './CompletePage';

/**
 * 完了画面（#/step/10）の「おすすめサービス」表示切り替えの画面テスト。
 * requirements.md §4-2・problem.txt 問題#34・progress.txt 29.1e 対応。
 *
 * 提携先URLが未設定（デフォルト）のときは非表示になることは CompletePage.test.js で確認する。
 * ここでは src/config/affiliateConfig をモックし、2つのURLが両方設定されたときに
 * 見出し・ボタンが表示されることを確認する
 * （jest.mock はファイル単位で静的に行う必要があるため、設定値ごとにファイルを分けている）。
 */

const FREELANCE_URL = 'https://example.com/freelance';
const CAREER_URL = 'https://example.com/career';

jest.mock('../config/affiliateConfig', () => ({
  FREELANCE_AFFILIATE_URL: 'https://example.com/freelance',
  CAREER_AFFILIATE_URL: 'https://example.com/career',
}));

function renderCompletePage() {
  render(
    <MemoryRouter initialEntries={['/step/10']}>
      <FormProvider>
        <CompletePage />
      </FormProvider>
    </MemoryRouter>
  );
}

test('提携先URLが両方設定されているときは「おすすめサービス」の見出し・ボタンが表示される', () => {
  renderCompletePage();

  expect(screen.getByRole('heading', { level: 4, name: 'おすすめサービス' })).toBeInTheDocument();

  const freelanceLink = screen.getByRole('link', {
    name: '案件を探しているフリーランスの方はこちら',
  });
  expect(freelanceLink).toHaveAttribute('href', FREELANCE_URL);
  expect(freelanceLink).toHaveAttribute('target', '_blank');
  expect(freelanceLink).toHaveAttribute('rel', 'noopener noreferrer');

  const careerLink = screen.getByRole('link', { name: '転職を考えている方はこちら' });
  expect(careerLink).toHaveAttribute('href', CAREER_URL);
  expect(careerLink).toHaveAttribute('target', '_blank');
  expect(careerLink).toHaveAttribute('rel', 'noopener noreferrer');
});
