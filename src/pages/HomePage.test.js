import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { FormProvider } from '../context/FormContext';
import HomePage from './HomePage';

/**
 * トップページの「ファイル読み込み」確認ダイアログの画面テスト。
 * progress.txt 25b.1 / problem.txt 問題#22 対応。
 */

const EXPECTED_BODY_TEXT =
  '当サービスで保存したファイル（.json）のみ読み込んでください。' +
  '当サービス以外で作成・編集したファイルを読み込んだことで生じた問題について' +
  ' 運営者は一切の責任を負いません。';

function renderHomePage() {
  render(
    <MemoryRouter>
      <FormProvider>
        <HomePage />
      </FormProvider>
    </MemoryRouter>
  );
}

describe('ファイル読み込み前の確認ダイアログ', () => {
  test('ヒーローの「ファイル読み込み」を押すとダイアログが表示され、文言が仕様どおり', () => {
    renderHomePage();

    const loadButtons = screen.getAllByRole('button', { name: 'ファイル読み込み' });
    fireEvent.click(loadButtons[0]);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('ファイル読み込み')).toBeInTheDocument();
    expect(within(dialog).getByText(EXPECTED_BODY_TEXT)).toBeInTheDocument();
    expect(EXPECTED_BODY_TEXT).not.toContain('、');

    expect(
      within(dialog).getByRole('button', { name: '同意してファイルを選ぶ' })
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'キャンセル' })).toBeInTheDocument();
  });

  test('「キャンセル」を押すとダイアログが閉じ、ファイル選択は開かない', () => {
    const clickSpy = jest.spyOn(HTMLInputElement.prototype, 'click');
    renderHomePage();

    const loadButtons = screen.getAllByRole('button', { name: 'ファイル読み込み' });
    fireEvent.click(loadButtons[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(clickSpy).not.toHaveBeenCalled();

    clickSpy.mockRestore();
  });

  test('Esc キーを押すとダイアログが閉じる', () => {
    renderHomePage();

    fireEvent.click(screen.getAllByRole('button', { name: 'ファイル読み込み' })[0]);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('下部CTAの「ファイル読み込み」を押しても同じダイアログが開く', () => {
    renderHomePage();

    const loadButtons = screen.getAllByRole('button', { name: 'ファイル読み込み' });
    expect(loadButtons).toHaveLength(2);

    fireEvent.click(loadButtons[1]);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

// ヒーローのリード文は AboutPage（運営者情報）の「サービス概要」と HomeLeadText コンポーネントで
// 共有している（progress.txt 27.3）。共有後もトップの表示が1文字も変わっていないことを確認する。
const EXPECTED_HERO_LEAD_TEXT =
  '一度作れば ボタン1つで PDF・Word・Excel すべての形式で保存。' +
  '会社や営業ごとに違うフォーマットに合わせて作り直す手間をなくします。' +
  ' 無料・登録不要 転職の営業もありません。';

describe('ヒーローのリード文（AboutPageと共有）', () => {
  test('リード文の表示テキストが従来と1文字も変わっていない', () => {
    renderHomePage();

    const leadElement = document.querySelector('.home-hero-lead');
    expect(leadElement).not.toBeNull();
    expect(leadElement.textContent).toBe(EXPECTED_HERO_LEAD_TEXT);
  });
});
