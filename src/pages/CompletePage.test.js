import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FormProvider } from '../context/FormContext';
import CompletePage from './CompletePage';

/**
 * 完了画面（#/step/10）の画面テスト（提携先URL未設定時）。
 * requirements.md §4-2・problem.txt 問題#34・progress.txt 29.1e 対応。
 *
 * src/config/affiliateConfig は未設定（空文字）がデフォルトのため、モックせずに
 * 「おすすめサービス」の見出し・ボタンが描画されないことを確認する。
 * 両方のURLが設定されたときに表示されることは CompletePage.affiliate.test.js で確認する。
 */

function renderCompletePage() {
  render(
    <MemoryRouter initialEntries={['/step/10']}>
      <FormProvider>
        <CompletePage />
      </FormProvider>
    </MemoryRouter>
  );
}

test('提携先URL未設定時は「おすすめサービス」の見出し・ボタンが表示されない', () => {
  renderCompletePage();

  expect(
    screen.queryByRole('heading', { level: 4, name: 'おすすめサービス' })
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('link', { name: '案件を探しているフリーランスの方はこちら' })
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole('link', { name: '転職を考えている方はこちら' })
  ).not.toBeInTheDocument();

  // 他の主要なボタン（ダウンロード・保存）のレイアウトには影響しないことを確認する
  expect(screen.getByRole('button', { name: 'PDFでダウンロード' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Wordファイルで保存' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Excelファイルで保存' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: '入力情報をファイルで保存' })).toBeInTheDocument();
});
