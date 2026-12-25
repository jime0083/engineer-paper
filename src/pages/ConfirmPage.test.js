import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useEffect } from 'react';
import { FormProvider, useFormContext } from '../context/FormContext';
import { migrateData } from '../utils/fileHandler';
import ConfirmPage from './ConfirmPage';

/**
 * 確認画面（ConfirmPage）の並びと職務経歴の一覧廃止の画面テスト。
 * progress.txt 32.1 / requirements.md §4b-1（2026-12-25 更新）対応。
 * problem.txt 変更#37: 職務経歴の一覧は長文で見づらいため廃止し、
 * 並びを「説明文 → PDFプレビューの枠 → 氏名・件数のまとめ → ボタン」にする。
 */

// テスト用データを読み込んでから ConfirmPage を描画するラッパー
function LoadAndRender({ data }) {
  const { loadData } = useFormContext();
  useEffect(() => {
    loadData(migrateData(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <ConfirmPage />;
}

function renderConfirmPageWithData(data) {
  render(
    <MemoryRouter initialEntries={['/step/9']}>
      <FormProvider>
        <LoadAndRender data={data} />
      </FormProvider>
    </MemoryRouter>
  );
}

const baseWorkHistory = {
  id: 1,
  startPeriod: { year: '2022', month: '4' },
  endPeriod: { year: '2023', month: '3' },
  isCurrentJob: false,
  projectName: 'ECサイトリニューアル',
  summary: 'ECサイトの刷新プロジェクト',
  scope: '要件定義から結合テストまで',
  duties: 'API設計・実装を担当',
  phases: ['要件定義', '実装・単体'],
  role: 'SE',
  scale: '5名',
  languages: 'Java',
  tools: 'Spring Boot',
};

const baseData = {
  profile: { lastName: '山田', firstName: '太郎' },
  address: {},
  contact: {},
  skills: [],
  workHistories: [baseWorkHistory],
  careers: [],
  selfPR: { selfPR: '' },
  creationDate: {},
};

describe('ConfirmPage 並びと職務経歴の一覧廃止', () => {
  test('説明文 → PDFプレビューの枠 → 氏名・件数のまとめ → ボタンの順で表示される', () => {
    renderConfirmPageWithData(baseData);

    const section = document.querySelector('.confirm-section');
    expect(section).not.toBeNull();

    const children = Array.from(section.children);
    const classNames = children.map((el) => el.className);

    expect(classNames).toEqual([
      'guide-text',
      'confirm-preview-area',
      'confirm-summary',
      'confirm-actions',
    ]);
  });

  test('職務経歴の一覧（見出し・項目）が表示されない', () => {
    renderConfirmPageWithData(baseData);

    expect(screen.queryByRole('heading', { name: '職務経歴' })).not.toBeInTheDocument();
    expect(document.querySelector('.confirm-workhistory-list')).toBeNull();
    expect(screen.queryByText('ECサイトの刷新プロジェクト')).not.toBeInTheDocument();
    expect(screen.queryByText('要件定義から結合テストまで')).not.toBeInTheDocument();
    expect(screen.queryByText('API設計・実装を担当')).not.toBeInTheDocument();
  });

  test('氏名・スキル数・職務経歴数・経歴数のまとめは引き続き表示される', () => {
    renderConfirmPageWithData(baseData);

    expect(screen.getByText('氏名')).toBeInTheDocument();
    expect(screen.getByText('山田 太郎')).toBeInTheDocument();
    expect(screen.getByText('スキル数')).toBeInTheDocument();
    expect(screen.getByText('職務経歴数')).toBeInTheDocument();
    expect(screen.getByText('経歴数')).toBeInTheDocument();
  });

  test('プレビューを表示・入力画面に戻る・データを保存のボタンが表示される', () => {
    renderConfirmPageWithData(baseData);

    expect(screen.getByRole('button', { name: 'プレビューを表示' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '入力画面に戻る' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'データを保存' })).toBeInTheDocument();
  });
});
