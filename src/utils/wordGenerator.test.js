/**
 * wordGenerator.js の職務経歴部分のテスト（requirements.md §4b-2 / progress.txt 30.5）。
 *
 * generateWordDocument() を直接呼び、生成された .docx（zip）の中の word/document.xml を
 * 検査することで、仕様どおりの構造（プロジェクト名行の結合・色・担当工程列・●・業務内容の
 * 見出し区切り）になっていること、既存の他セクション（基本情報・経歴・スキル・自己PR）が
 * 変わっていないことを確認する。
 */
import { Packer } from 'docx';
import JSZip from 'jszip';
import { generateWordDocument } from './wordGenerator';
import { WORK_PHASES } from '../config/workPhases';

/** 他セクションの表示に使う最小限の共通データ */
function buildFormData(workHistories) {
  return {
    profile: {
      lastName: '栗田',
      firstName: '太郎',
      lastNameKana: 'クリタ',
      firstNameKana: 'タロウ',
      birthDate: { year: 1990, month: 1, day: 1 },
      gender: 'male',
      qualifications: '基本情報技術者',
      specialties: '',
    },
    address: {
      postalCode: '100-0001',
      prefecture: '東京都',
      city: '千代田区',
      address: '1-1-1',
      nearestStation: '東京駅',
    },
    contact: { phone: '090-0000-0000', email: 'test@example.com' },
    skills: [{ id: 1, name: 'JavaScript', experience: '3年', description: 'フロントエンド開発', isConfirmed: true }],
    workHistories,
    careers: [
      {
        id: 1,
        startPeriod: { year: 2015, month: 4 },
        endPeriod: { year: 2020, month: 3 },
        isCurrentJob: false,
        company: '株式会社テスト',
        isConfirmed: true,
      },
    ],
    selfPR: { selfPR: '自己PR本文' },
    creationDate: { creationDate: { year: 2026, month: 12, day: 24 } },
  };
}

/** generateWordDocument() の結果から word/document.xml の文字列を取り出す */
async function extractDocumentXml(formData) {
  const doc = generateWordDocument(formData);
  const buffer = await Packer.toBuffer(doc);
  const zip = await JSZip.loadAsync(buffer);
  return zip.file('word/document.xml').async('string');
}

function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}

// 5件（概要・担当範囲・業務内容のどれかを空欄にしたケースを含む。うち1件は150文字・5行の長文）
const workHistories = [
  {
    id: 1,
    projectName: 'ECサイトリニューアルプロジェクト',
    isConfirmed: true,
    startPeriod: { year: 2024, month: 1 },
    endPeriod: { year: 2024, month: 12 },
    isCurrentJob: false,
    summary: 'ECサイトの全面リニューアルプロジェクトであり既存システムの刷新を行った',
    scope: 'フロントエンド全般の設計・実装を担当し他メンバーのレビューも行った',
    duties: '要件定義から詳細設計・実装・テストまで一貫して担当した',
    phases: ['要件定義', '基本設計', '実装・単体'],
    role: 'サブリーダー',
    scale: '10名',
    languages: 'JavaScript\nTypeScript',
    tools: 'React\nAWS',
  },
  {
    id: 2,
    projectName: '社内業務システム刷新プロジェクト',
    isConfirmed: true,
    startPeriod: { year: 2023, month: 4 },
    endPeriod: { year: 2023, month: 12 },
    isCurrentJob: false,
    summary: '', // 概要は空欄
    scope: '基盤設計とコードレビューを担当した',
    duties: 'インフラ構築と運用設計を担当した',
    phases: ['詳細設計', '結合テスト'],
    role: 'メンバー',
    scale: '5名',
    languages: 'Java',
    tools: 'Docker',
  },
  {
    id: 3,
    projectName: '在庫管理APIの開発プロジェクト',
    isConfirmed: true,
    startPeriod: { year: 2022, month: 6 },
    endPeriod: { year: 2023, month: 3 },
    isCurrentJob: false,
    summary: '在庫管理システムのAPI基盤を刷新するプロジェクトであった',
    scope: '', // 担当範囲は空欄
    duties: 'API設計・実装・単体テストを担当した',
    phases: [], // 担当工程は未選択
    role: 'メンバー',
    scale: '3名',
    languages: 'Go',
    tools: '-',
  },
  {
    id: 4,
    projectName: '全社共通基盤の構築プロジェクト',
    isConfirmed: true,
    startPeriod: { year: 2021, month: 1 },
    endPeriod: { year: 2022, month: 5 },
    isCurrentJob: false,
    summary: '全社の共通基盤を刷新するプロジェクトに参加した',
    scope: '要件定義から保守まで一貫して関与した',
    duties: '', // 業務内容は空欄
    phases: [...WORK_PHASES], // 全7工程
    role: 'リーダー',
    scale: '20名',
    languages: 'Python',
    tools: 'Kubernetes',
  },
  {
    id: 5,
    projectName: '長文確認用プロジェクト（5件目・長文ケース）',
    isConfirmed: true,
    startPeriod: { year: 2020, month: 1 },
    endPeriod: { year: 2020, month: 12 },
    isCurrentJob: false,
    summary: 'あ'.repeat(150),
    scope: 'い'.repeat(150),
    duties: Array.from({ length: 5 }, () => 'う'.repeat(30)).join('\n'),
    phases: ['保守・運用'],
    role: 'メンバー',
    scale: '1名',
    languages: 'PHP',
    tools: 'MySQL',
  },
];

describe('wordGenerator: 職務経歴（requirements.md §4b-2）', () => {
  let documentXml;

  beforeAll(async () => {
    documentXml = await extractDocumentXml(buildFormData(workHistories));
  });

  test('プロジェクト名の行が横幅いっぱい（列結合）・太字・#263FA8・背景#E3F1FDで件数ぶん出力される', () => {
    expect(countOccurrences(documentXml, '263FA8')).toBe(workHistories.length);
    expect(countOccurrences(documentXml, 'E3F1FD')).toBe(workHistories.length);
    // 職務経歴テーブルの総列数（5＋担当工程7）ぶん列結合されていること
    expect(countOccurrences(documentXml, '<w:gridSpan w:val="12"/>')).toBe(workHistories.length);
    workHistories.forEach((history) => {
      expect(documentXml).toContain(history.projectName);
    });
    // 「【プロジェクト】」は付けない
    expect(documentXml).not.toContain('【プロジェクト】');
  });

  test('業務内容は【概要】【担当範囲】【業務内容】の見出しで区切られ、空欄の項目は見出しごと表示されない', () => {
    const expectedSummary = workHistories.filter((h) => h.summary.trim()).length;
    const expectedScope = workHistories.filter((h) => h.scope.trim()).length;
    const expectedDuties = workHistories.filter((h) => h.duties.trim()).length;

    expect(countOccurrences(documentXml, '【概要】')).toBe(expectedSummary);
    expect(countOccurrences(documentXml, '【担当範囲】')).toBe(expectedScope);
    expect(countOccurrences(documentXml, '【業務内容】')).toBe(expectedDuties);
    // 旧「業務概要」ラベルは廃止されている
    expect(documentXml).not.toContain('業務概要');
  });

  test('担当工程は列見出しが縦書きで、選択した工程にのみ「●」が付く', () => {
    WORK_PHASES.forEach((phase) => {
      expect(documentXml).toContain(phase);
    });
    // 担当工程の列見出し7列ぶん、縦書き指定（tbRl）になっている
    expect(countOccurrences(documentXml, 'tbRl')).toBe(WORK_PHASES.length);

    const expectedMarks = workHistories.reduce((sum, h) => sum + h.phases.length, 0);
    expect(countOccurrences(documentXml, '●')).toBe(expectedMarks);
  });

  test('テーブルの列幅固定（tblLayout=fixed）は維持される（問題#12 の崩れ対策）', () => {
    // 基本情報・経歴・スキル・職務経歴の4テーブルとも fixed レイアウト
    expect(countOccurrences(documentXml, 'w:tblLayout')).toBe(4);
    expect(documentXml).not.toContain('Heading2');
  });

  test('他のセクション（基本情報・経歴・スキル・自己PR）の表示は変わらない', () => {
    expect(documentXml).toContain('栗田');
    expect(documentXml).toContain('株式会社テスト');
    expect(documentXml).toContain('JavaScript');
    expect(documentXml).toContain('自己PR本文');
  });

  test('5件・各項目長文でも例外にならずプロジェクト名行が件数ぶん出力される', async () => {
    const longHistories = workHistories.map((history, index) => ({
      ...history,
      id: 100 + index,
      projectName: `長文プロジェクト${index + 1}`,
      summary: 'あ'.repeat(150),
      scope: 'い'.repeat(150),
      duties: Array.from({ length: 5 }, () => 'う'.repeat(30)).join('\n'),
    }));
    const xml = await extractDocumentXml(buildFormData(longHistories));
    expect(countOccurrences(xml, '263FA8')).toBe(longHistories.length);
    expect(countOccurrences(xml, '<w:gridSpan w:val="12"/>')).toBe(longHistories.length);
  });
});
