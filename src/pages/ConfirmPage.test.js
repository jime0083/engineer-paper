import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useEffect } from 'react';
import { FormProvider, useFormContext } from '../context/FormContext';
import { migrateData } from '../utils/fileHandler';
import ConfirmPage from './ConfirmPage';

/**
 * 確認画面（ConfirmPage）の職務経歴表示の画面テスト。
 * progress.txt 30.3 / requirements.md §4b-1 対応。
 * 入力画面（30.2）は並行作業中のため、画面操作ではなく
 * 保存済みJSON相当のデータを loadData（migrateData 経由）で読み込んで確認する。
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

const emptyFieldsWorkHistory = {
  id: 2,
  startPeriod: { year: '2021', month: '4' },
  endPeriod: { year: '2022', month: '3' },
  isCurrentJob: false,
  projectName: '社内ツール開発',
  summary: '',
  scope: '',
  duties: '',
  phases: [],
  role: '',
  scale: '',
  languages: '',
  tools: '',
};

describe('ConfirmPage 職務経歴の表示（新項目）', () => {
  test('概要・担当範囲・業務内容・担当工程が表示され、旧「業務概要」の表示が残っていない', () => {
    renderConfirmPageWithData({
      profile: { lastName: '山田', firstName: '太郎' },
      address: {},
      contact: {},
      skills: [],
      workHistories: [baseWorkHistory],
      careers: [],
      selfPR: { selfPR: '' },
      creationDate: {},
    });

    expect(screen.getByText('ECサイトリニューアル')).toBeInTheDocument();
    expect(screen.getByText('概要')).toBeInTheDocument();
    expect(screen.getByText('ECサイトの刷新プロジェクト')).toBeInTheDocument();
    expect(screen.getByText('担当範囲')).toBeInTheDocument();
    expect(screen.getByText('要件定義から結合テストまで')).toBeInTheDocument();
    expect(screen.getByText('業務内容')).toBeInTheDocument();
    expect(screen.getByText('API設計・実装を担当')).toBeInTheDocument();
    expect(screen.getByText('担当工程')).toBeInTheDocument();
    // WORK_PHASES の順（要件定義→実装・単体）で表示される
    expect(screen.getByText('要件定義／実装・単体')).toBeInTheDocument();

    // 旧「業務概要」というラベルの表示は残っていない
    expect(screen.queryByText('業務概要')).not.toBeInTheDocument();
  });

  test('旧形式JSON（description のみ）を読み込むと、業務内容として表示される', () => {
    renderConfirmPageWithData({
      profile: { lastName: '鈴木', firstName: '花子' },
      address: {},
      contact: {},
      skills: [],
      workHistories: [
        {
          id: 1,
          projectName: '旧形式プロジェクト',
          description: '旧形式の業務概要の文章',
          role: '',
          scale: '',
          languages: '',
          tools: '',
        },
      ],
      careers: [],
      selfPR: { selfPR: '' },
      creationDate: {},
    });

    expect(screen.getByText('旧形式プロジェクト')).toBeInTheDocument();
    expect(screen.getByText('旧形式の業務概要の文章')).toBeInTheDocument();
    expect(screen.queryByText('業務概要')).not.toBeInTheDocument();
  });

  test('概要・担当範囲・業務内容・担当工程が空欄のとき「-」で自然に表示される', () => {
    renderConfirmPageWithData({
      profile: { lastName: '佐藤', firstName: '次郎' },
      address: {},
      contact: {},
      skills: [],
      workHistories: [emptyFieldsWorkHistory],
      careers: [],
      selfPR: { selfPR: '' },
      creationDate: {},
    });

    expect(screen.getByText('社内ツール開発')).toBeInTheDocument();
    const dashes = screen.getAllByText('-');
    // 概要・担当範囲・業務内容・担当工程の4項目すべてが「-」表示
    expect(dashes.length).toBe(4);
  });

  test('職務経歴が未入力のときは一覧に「未入力」と表示される', () => {
    renderConfirmPageWithData({
      profile: { lastName: '', firstName: '' },
      address: {},
      contact: {},
      skills: [],
      workHistories: [
        { id: 1, projectName: '', summary: '', scope: '', duties: '', phases: [] },
      ],
      careers: [],
      selfPR: { selfPR: '' },
      creationDate: {},
    });

    expect(screen.getByRole('heading', { name: '職務経歴' })).toBeInTheDocument();
    expect(screen.getAllByText('未入力').length).toBeGreaterThan(0);
  });
});
