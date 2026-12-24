import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FormProvider } from '../context/FormContext';
import WorkHistoryPage from './WorkHistoryPage';

/**
 * 職務経歴ページ（WorkHistoryCard）の画面テスト（progress.txt 30.2・requirements.md §4b-1）。
 * - 概要・担当範囲・業務内容・担当工程が仕様どおりの並び順・文言で表示される
 * - 入力値が保持され、確認済み（OK）→編集で戻っても値が残る
 */

function renderWorkHistoryPage() {
  render(
    <MemoryRouter initialEntries={['/step/5']}>
      <FormProvider>
        <WorkHistoryPage />
      </FormProvider>
    </MemoryRouter>
  );
}

describe('職務経歴カード（WorkHistoryCard）', () => {
  test('§4b-1 どおりの項目・順番・プレースホルダーで表示される', () => {
    renderWorkHistoryPage();

    const labels = screen
      .getAllByText(/プロジェクト名|^概要$|担当範囲|業務内容|担当工程|役割|規模|使用言語|FW・MW・ツール等/)
      .map((el) => el.textContent.replace('*', ''));

    const expectedOrder = [
      'プロジェクト名',
      '概要',
      '担当範囲',
      '業務内容',
      '担当工程',
      '役割',
      '規模',
      '使用言語',
      'FW・MW・ツール等',
    ];

    // labels には textarea-count 等の無関係な要素は含まれない想定だが、
    // 念のため期待する並び順がこの順に現れることだけを確認する
    let searchFrom = 0;
    expectedOrder.forEach((label) => {
      const idx = labels.indexOf(label, searchFrom);
      expect(idx).toBeGreaterThanOrEqual(searchFrom);
      searchFrom = idx + 1;
    });

    expect(
      screen.getByPlaceholderText('プロジェクトの目的や全体像を記入してください')
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText('担当した範囲を記入してください')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('担当した業務の内容を記入してください')).toBeInTheDocument();

    // 業務概要の欄は削除されている
    expect(screen.queryByText('業務概要')).not.toBeInTheDocument();

    // 担当工程の7つの選択肢（この順）
    const phaseOptions = [
      '要件定義',
      '基本設計',
      '詳細設計',
      '実装・単体',
      '結合テスト',
      '総合テスト',
      '保守・運用',
    ];
    phaseOptions.forEach((phase) => {
      expect(screen.getByRole('checkbox', { name: phase })).toBeInTheDocument();
    });
  });

  test('入力値が保持され、確認済み（OK）→編集で戻っても残る', () => {
    renderWorkHistoryPage();

    fireEvent.change(screen.getByLabelText('プロジェクト名', { exact: false }), {
      target: { value: '基幹システム刷新プロジェクト' },
    });
    fireEvent.change(screen.getByLabelText('概要'), {
      target: { value: '既存システムの刷新を目的としたプロジェクト' },
    });
    fireEvent.change(screen.getByLabelText('担当範囲'), {
      target: { value: '要件定義から結合テストまで' },
    });
    fireEvent.change(screen.getByLabelText('業務内容'), {
      target: { value: '要件のヒアリングと基本設計を担当' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: '要件定義' }));
    fireEvent.click(screen.getByRole('checkbox', { name: '基本設計' }));

    // 開始年月（必須）を入れてから確認（OK）する
    const [startYearSelect] = screen.getAllByLabelText('年', { exact: false });
    fireEvent.change(startYearSelect, { target: { value: '2023' } });
    const [startMonthSelect] = screen.getAllByLabelText('月', { exact: false });
    fireEvent.change(startMonthSelect, { target: { value: '4' } });
    fireEvent.click(screen.getByRole('checkbox', { name: '在職中' }));

    fireEvent.click(screen.getByRole('button', { name: 'OK' }));

    // 確認済みになり折りたたまれるので、ヘッダーの展開ボタンで再度開く
    fireEvent.click(screen.getByRole('button', { name: '展開する' }));

    // 展開後は「編集」ボタンが表示される（確認済み→編集に戻った状態）
    expect(screen.getByRole('button', { name: '編集' })).toBeInTheDocument();

    expect(screen.getByLabelText('プロジェクト名', { exact: false })).toHaveValue(
      '基幹システム刷新プロジェクト'
    );
    expect(screen.getByLabelText('概要')).toHaveValue('既存システムの刷新を目的としたプロジェクト');
    expect(screen.getByLabelText('担当範囲')).toHaveValue('要件定義から結合テストまで');
    expect(screen.getByLabelText('業務内容')).toHaveValue('要件のヒアリングと基本設計を担当');
    expect(screen.getByRole('checkbox', { name: '要件定義' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: '基本設計' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: '詳細設計' })).not.toBeChecked();
  });
});
