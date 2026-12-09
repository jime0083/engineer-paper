import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormContext } from '../context/FormContext';
import { readJsonFile, validateLoadedData, migrateData } from '../utils/fileHandler';
import Alert from '../components/common/Alert';
import Reveal from '../components/common/Reveal';
import Modal from '../components/common/Modal';
import './HomePage.css';

const LOAD_CONFIRM_TEXT =
  '当サービスで保存したファイル（.json）のみ読み込んでください。' +
  '当サービス以外で作成・編集したファイルを読み込んだことで生じた問題について' +
  ' 運営者は一切の責任を負いません。';

/**
 * トップページ（モックA「書類エディトリアル」を移植）
 * - スクロールで各要素がフェード＋スライドで登場（Reveal）
 * - ヒーローは背景写真を使わず「原稿用紙の罫線」地紋のみ。右側は実物の入力画面・書類を
 *   模したCSSグラフィック（装飾のため aria-hidden。中の入力欄・ボタンはフォーカス対象外）
 * - 「作成できる書類」「選ばれる理由」の図版も写真ではなく、実物の書類・入力画面・
 *   職務経歴カードをCSSで再現した装飾グラフィック（aria-hidden）
 * - 訴求ポイント3点：
 *   ①ボタン1つで PDF / Word / Excel 全形式保存（フォーマット違いによる作り直しを解消）
 *   ②無料・転職の営業なし
 *   ③職務経歴の並び替えがクリック1つ・編集が簡単
 */

function HomePage() {
  const navigate = useNavigate();
  const { loadData, resetData } = useFormContext();
  const fileInputRef = useRef(null);
  const cardStackRef = useRef(null);
  const [error, setError] = useState(null);
  const [isLoadConfirmOpen, setIsLoadConfirmOpen] = useState(false);

  // ヒーロー右側の入力カード（装飾）にカーソル視差（傾き）を付ける。
  // マウス操作（pointer: fine）かつ prefers-reduced-motion が無効のときのみ有効にする。
  useEffect(() => {
    const prefersReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasFinePointer = window.matchMedia('(pointer: fine)').matches;
    const cardStack = cardStackRef.current;

    if (prefersReduceMotion || !hasFinePointer || !cardStack) {
      return undefined;
    }

    const MAX_TILT_DEG = 6;

    const handleMouseMove = (event) => {
      const rect = cardStack.getBoundingClientRect();
      const ratioX = (event.clientX - rect.left) / rect.width; // 0〜1
      const ratioY = (event.clientY - rect.top) / rect.height; // 0〜1
      const tiltY = (ratioX - 0.5) * 2 * MAX_TILT_DEG;
      const tiltX = (0.5 - ratioY) * 2 * MAX_TILT_DEG;

      cardStack.style.setProperty('--tilt-x', `${tiltX.toFixed(2)}deg`);
      cardStack.style.setProperty('--tilt-y', `${tiltY.toFixed(2)}deg`);
    };

    const handleMouseLeave = () => {
      cardStack.style.setProperty('--tilt-x', '0deg');
      cardStack.style.setProperty('--tilt-y', '0deg');
    };

    cardStack.addEventListener('mousemove', handleMouseMove);
    cardStack.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      cardStack.removeEventListener('mousemove', handleMouseMove);
      cardStack.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, []);

  const handleCreateSkillSheet = () => {
    resetData();
    navigate('/step/1');
  };

  const handleLoadSkillSheet = () => {
    setIsLoadConfirmOpen(true);
  };

  const handleCloseLoadConfirm = () => {
    setIsLoadConfirmOpen(false);
  };

  // ユーザー操作（クリック）の流れの中で同期的に input.click() を呼ぶ必要があるため、
  // setIsLoadConfirmOpen の後に await/setTimeout を挟まない
  const handleConfirmLoad = () => {
    setIsLoadConfirmOpen(false);
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await readJsonFile(file);
      const validation = validateLoadedData(data);

      if (!validation.isValid) {
        setError(validation.errors.join('\n'));
        return;
      }

      if (validation.warnings?.length > 0) {
        // 警告があっても続行（古いバージョンのファイルなど）
      }

      const migratedData = migrateData(data);
      loadData(migratedData);
      navigate('/step/1');
    } catch (err) {
      setError(err.message || 'ファイルの読み込みに失敗しました');
    }

    event.target.value = '';
  };

  return (
    <div className="home-page">
      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => setError(null)}
        />
      )}

      {/* ===== ヒーロー（原稿用紙の罫線地紋＋「入力すると書類が組み上がる」構図） ===== */}
      <section className="home-hero">
        <div className="home-hero-inner">
          <div className="home-hero-copy">
            <Reveal as="p" className="home-eyebrow" delay={0}>
              {'// SKILL SHEET MAKER — FOR ENGINEERS'}
            </Reveal>
            <Reveal as="h1" className="home-hero-title" delay={100}>
              <span className="rule-heading">
                スキルシートの
                <br />
                面倒くさいから解放
              </span>
            </Reveal>
            <Reveal as="p" className="home-hero-lead" delay={200}>
              一度作れば ボタン1つで PDF・Word・Excel すべての形式で保存。
              <br />
              会社や営業ごとに違うフォーマットに合わせて作り直す手間をなくします。
              無料・登録不要 転職の営業もありません。
            </Reveal>

            <Reveal className="home-hero-actions" delay={300}>
              <button
                type="button"
                className="home-btn home-btn--primary"
                onClick={handleCreateSkillSheet}
              >
                無料でスキルシートを作成
              </button>
              <button
                type="button"
                className="home-btn home-btn--ghost"
                onClick={handleLoadSkillSheet}
              >
                ファイル読み込み
              </button>
            </Reveal>
          </div>

          {/* 右側は装飾のみ（実物の書類・入力画面を模したCSSグラフィック）。
              読み上げ対象外にし、中の入力欄・ボタンはフォーカス対象から外す */}
          <div className="home-hero-visual" aria-hidden="true">
            <Reveal className="hero-assembly" delay={200}>
              <div className="hero-assembly-doc">
                <div className="doc-mini doc-mini--hero">
                  <div className="doc-mini-head">
                    <span className="doc-mini-title">スキルシート</span>
                    <span className="doc-mini-date">作成日</span>
                  </div>
                  <div className="doc-mini-row">
                    <span className="doc-mini-label">氏名</span>
                    <span className="doc-mini-skel doc-mini-skel--name" />
                  </div>
                  <div className="doc-mini-section">
                    <span className="doc-mini-section-label">経歴</span>
                    <span className="doc-mini-skel" />
                    <span className="doc-mini-skel doc-mini-skel--short" />
                  </div>
                  <div className="doc-mini-section">
                    <span className="doc-mini-section-label">スキル</span>
                    <div className="doc-mini-tags">
                      <span className="doc-mini-tag" />
                      <span className="doc-mini-tag" />
                      <span className="doc-mini-tag" />
                    </div>
                  </div>
                  <div className="doc-mini-section">
                    <span className="doc-mini-section-label">職務経歴</span>
                    <span className="doc-mini-skel" />
                    <span className="doc-mini-skel" />
                  </div>
                </div>
              </div>

              <svg className="hero-assembly-flow" viewBox="0 0 100 100" focusable="false">
                <path className="hero-flow-path" d="M10 92 C 10 40, 55 15, 92 10" />
                <circle className="hero-flow-dot" cx="92" cy="10" r="5" />
              </svg>

              <div className="hero-assembly-card">
                <div className="mock-input-card-stack" ref={cardStackRef}>
                  <span className="mock-input-card-tape" />
                  <div className="mock-input-card">
                    <div className="mock-stepper">
                      <div className="mock-step is-done">
                        <span className="mock-step-icon">✓</span>
                        <span className="mock-step-label">プロフィール</span>
                      </div>
                      <div className="mock-step-connector is-done" />
                      <div className="mock-step is-current">
                        <span className="mock-step-icon">●</span>
                        <span className="mock-step-label">住所</span>
                      </div>
                      <div className="mock-step-connector" />
                      <div className="mock-step">
                        <span className="mock-step-icon">3</span>
                        <span className="mock-step-label">連絡先</span>
                      </div>
                      <div className="mock-step-connector" />
                      <div className="mock-step">
                        <span className="mock-step-icon">4</span>
                        <span className="mock-step-label">スキル</span>
                      </div>
                    </div>

                    <div className="mock-field-row">
                      <label className="mock-field">
                        <span className="mock-field-label">姓</span>
                        <input
                          className="mock-field-input"
                          placeholder="山田"
                          readOnly
                          tabIndex={-1}
                        />
                      </label>
                      <label className="mock-field">
                        <span className="mock-field-label">名</span>
                        <input
                          className="mock-field-input"
                          placeholder="太郎"
                          readOnly
                          tabIndex={-1}
                        />
                      </label>
                    </div>
                    <div className="mock-field-row">
                      <label className="mock-field">
                        <span className="mock-field-label">セイ</span>
                        <input
                          className="mock-field-input"
                          placeholder="ヤマダ"
                          readOnly
                          tabIndex={-1}
                        />
                      </label>
                      <label className="mock-field">
                        <span className="mock-field-label">メイ</span>
                        <input
                          className="mock-field-input"
                          placeholder="タロウ"
                          readOnly
                          tabIndex={-1}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== 作成できる書類（契約書の行は無し。CTAは1つだけ） ===== */}
      <section className="home-docs">
        <div className="home-section-inner">
          <Reveal as="p" className="home-eyebrow">{'// DOCUMENTS'}</Reveal>
          <Reveal as="h2" className="home-section-title" delay={80}>
            作成できる書類
          </Reveal>

          <Reveal className="home-doc-panel">
            <div className="home-doc-content">
              <div className="home-doc-info">
                <h3 className="home-doc-title">スキルシート</h3>
                <p className="home-doc-text">
                  スキル・職務経歴・経歴・自己PRなど エンジニアの実務に沿った項目で作成できます。
                </p>
                <div className="home-doc-formats" aria-hidden="true">
                  <span className="format-badge format-badge--pdf">PDF</span>
                  <span className="format-badge format-badge--word">Word</span>
                  <span className="format-badge format-badge--excel">Excel</span>
                </div>
              </div>
              <div className="home-doc-actions">
                <button
                  type="button"
                  className="home-btn home-btn--primary home-btn--sm"
                  onClick={handleCreateSkillSheet}
                >
                  無料でスキルシートを作成
                </button>
              </div>
            </div>

            {/* 装飾（実物の書類を縮小したCSSグラフィック）。読み上げ対象外 */}
            <div className="home-doc-visual" aria-hidden="true">
              <div className="doc-mini doc-mini--panel">
                <div className="doc-mini-head">
                  <span className="doc-mini-title">スキルシート</span>
                  <span className="doc-mini-date">作成日</span>
                </div>
                <div className="doc-mini-row">
                  <span className="doc-mini-label">氏名</span>
                  <span className="doc-mini-skel doc-mini-skel--name" />
                </div>
                <div className="doc-mini-section">
                  <span className="doc-mini-section-label">経歴</span>
                  <span className="doc-mini-skel" />
                </div>
                <div className="doc-mini-section">
                  <span className="doc-mini-section-label">スキル</span>
                  <div className="doc-mini-tags">
                    <span className="doc-mini-tag" />
                    <span className="doc-mini-tag" />
                    <span className="doc-mini-tag" />
                  </div>
                </div>
                <div className="doc-mini-section">
                  <span className="doc-mini-section-label">職務経歴</span>
                  <span className="doc-mini-skel" />
                  <span className="doc-mini-skel doc-mini-skel--short" />
                </div>
                <div className="doc-mini-section">
                  <span className="doc-mini-section-label">自己PR</span>
                  <span className="doc-mini-skel" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== 選ばれる理由（訴求ポイント3点） ===== */}
      <section className="home-features">
        <div className="home-section-inner">
          <Reveal as="p" className="home-eyebrow">{'// FEATURES'}</Reveal>
          <Reveal as="h2" className="home-section-title" delay={80}>
            スキルシートメーカーが選ばれる理由
          </Reveal>

          {/* 特徴1: 全形式で保存（書類から PDF/Word/Excel の3枚が扇状に広がる構図） */}
          <div className="home-feature">
            <Reveal className="home-feature-body">
              <h3 className="home-feature-title">全形式で保存、作り直しはもう不要</h3>
              <p className="home-feature-text">
                エンジニアごとにスキルシートのフォーマットは違い 会社や営業が変わるたびに新しく作らされるのは面倒です。
                <br />
                ここで一度作成すれば ボタン1つで PDF・Word・Excel すべての形式で保存でき どの提出先にもそのまま対応できます。
              </p>
            </Reveal>
            <Reveal className="home-feature-visual" delay={120} aria-hidden="true">
              <div className="visual-allformats">
                <div className="visual-allformats-stage">
                  <div className="doc-mini doc-mini--compact">
                    <div className="doc-mini-head">
                      <span className="doc-mini-title">スキルシート</span>
                      <span className="doc-mini-date">作成日</span>
                    </div>
                    <div className="doc-mini-row">
                      <span className="doc-mini-label">氏名</span>
                      <span className="doc-mini-skel doc-mini-skel--name" />
                    </div>
                    <div className="doc-mini-section">
                      <span className="doc-mini-section-label">経歴</span>
                      <span className="doc-mini-skel" />
                    </div>
                    <div className="doc-mini-section">
                      <span className="doc-mini-section-label">スキル</span>
                      <div className="doc-mini-tags">
                        <span className="doc-mini-tag" />
                        <span className="doc-mini-tag" />
                      </div>
                    </div>
                  </div>
                  <div className="visual-allformats-files">
                    <div className="file-card file-card--pdf">
                      <span className="file-card-label">PDF</span>
                    </div>
                    <div className="file-card file-card--word">
                      <span className="file-card-label">Word</span>
                    </div>
                    <div className="file-card file-card--excel">
                      <span className="file-card-label">Excel</span>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>

          {/* 特徴2: 無料・営業無し（営業メールが来ない受信箱の空状態＋¥0） */}
          <div className="home-feature home-feature--reverse">
            <Reveal className="home-feature-body">
              <h3 className="home-feature-title">エージェントからの営業無し、もちろん無料</h3>
              <p className="home-feature-text">
                {'会員登録は不要 すべての機能を無料で使えます。' +
                  '他のスキルシート作成サービスにありがちな 転職をすすめる営業連絡も一切ありません。'}
              </p>
            </Reveal>
            <Reveal className="home-feature-visual" delay={120} aria-hidden="true">
              <div className="visual-inbox">
                <div className="inbox-frame">
                  <div className="inbox-frame-head">
                    <span className="inbox-dot" />
                    <span className="inbox-dot" />
                    <span className="inbox-dot" />
                  </div>
                  <div className="inbox-empty">
                    <span className="inbox-empty-number">0</span>
                    <p className="inbox-empty-note">通知 0件</p>
                  </div>
                </div>
                <p className="price-tag">¥0</p>
              </div>
            </Reveal>
          </div>

          {/* 特徴3: 並び替え簡単（職務経歴カード2枚が実際に入れ替わる） */}
          <div className="home-feature">
            <Reveal className="home-feature-body">
              <h3 className="home-feature-title">並び替えはクリック1つ、編集が簡単</h3>
              <p className="home-feature-text">
                {'職務経歴の並び替えはクリック1つで完了。' +
                  '項目の追加や修正もフォームに沿って入力するだけで 常に最新のスキルシートを保てます。'}
              </p>
            </Reveal>
            <Reveal className="home-feature-visual" delay={120} aria-hidden="true">
              <div className="visual-career">
                <div className="career-row career-row--a">
                  <div className="career-row-reorder">
                    <button type="button" className="career-arrow" tabIndex={-1} aria-hidden="true">
                      ▲
                    </button>
                    <button type="button" className="career-arrow" tabIndex={-1} aria-hidden="true">
                      ▼
                    </button>
                  </div>
                  <span className="career-row-number">1</span>
                  <span className="career-row-name">株式会社〇〇〇〇</span>
                  <span className="career-row-period">2020/04〜2023/03</span>
                </div>
                <div className="career-row career-row--b">
                  <div className="career-row-reorder">
                    <button type="button" className="career-arrow" tabIndex={-1} aria-hidden="true">
                      ▲
                    </button>
                    <button type="button" className="career-arrow" tabIndex={-1} aria-hidden="true">
                      ▼
                    </button>
                  </div>
                  <span className="career-row-number">2</span>
                  <span className="career-row-name">フリーランス</span>
                  <span className="career-row-period">2023/04〜</span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== 下部CTA（全幅ダーク背景の締めくくり） ===== */}
      <Reveal as="section" className="home-cta">
        <div className="home-section-inner home-cta-inner">
          <p className="home-eyebrow">{'// GET STARTED'}</p>
          <h2 className="home-cta-title">
            次にスキルシートを求められたら作るのは最後の1枚に。
          </h2>
          <div className="home-hero-actions home-cta-actions">
            <button
              type="button"
              className="home-btn home-btn--primary"
              onClick={handleCreateSkillSheet}
            >
              無料でスキルシートを作成
            </button>
            <button
              type="button"
              className="home-btn home-btn--ghost"
              onClick={handleLoadSkillSheet}
            >
              ファイル読み込み
            </button>
          </div>
        </div>
      </Reveal>

      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".json"
        style={{ display: 'none' }}
      />

      <Modal
        isOpen={isLoadConfirmOpen}
        onClose={handleCloseLoadConfirm}
        title="ファイル読み込み"
        showCloseButton={false}
        className="home-load-confirm"
      >
        <p className="home-load-confirm-text">{LOAD_CONFIRM_TEXT}</p>
        <div className="home-load-confirm-actions">
          <button
            type="button"
            className="home-btn home-btn--ghost home-btn--sm"
            onClick={handleCloseLoadConfirm}
          >
            キャンセル
          </button>
          <button
            type="button"
            className="home-btn home-btn--primary home-btn--sm"
            onClick={handleConfirmLoad}
          >
            同意してファイルを選ぶ
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default HomePage;
