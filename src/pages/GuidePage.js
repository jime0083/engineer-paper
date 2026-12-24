import React, { useEffect } from 'react';
import SkillSheetGuide from '../components/common/SkillSheetGuide';
import './GuidePage.css';

const PAGE_TITLE = 'スキルシートの書き方 | スキルシートメーカー';
const PAGE_DESCRIPTION = 'エンジニア向けスキルシートの書き方のコツと、よくある質問をまとめています。';

/**
 * 書き方ページ（/guide/）
 * requirements.md §4-2b・§4-3 のとおり、既存の SkillSheetGuide（スキルシートとは／
 * 書き方のコツ／よくある質問）をそのまま流用し、見出し（h1）と作成CTAを追加した
 * 独立の公開ページ。
 *
 * requirements.md §4-2（2026-12-24 追加・problem.txt 問題#32）のとおり、
 * 「職務経歴の書き方」（docs/content/guide-work-history.md）を「よくある質問」の前に
 * 表示するため、SkillSheetGuide に showWorkHistoryGuide=true を渡す。
 * このセクションは /guide/ だけに表示し、入力ステップ下（MainLayout）の表示は変えない。
 *
 * SkillSheetGuide は showTitle=false・withWrapper=false で呼び出し、
 * ①内部の見出し（h2）を省いて本ページの h1 と重複させない
 * ②広告枠（AdPlaceholder）は PublicLayout 側の枠のみにし、二重表示を避ける
 */
function GuidePage() {
  useEffect(() => {
    document.title = PAGE_TITLE;

    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'description');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', PAGE_DESCRIPTION);
  }, []);

  return (
    <div className="guide-page">
      <div className="guide-page-container">
        <h1 className="guide-page-title">スキルシートの書き方</h1>

        <div className="guide-page-cta">
          <a
            className="button button--primary button--large"
            href={`${process.env.PUBLIC_URL}/#/step/1`}
          >
            無料でスキルシートを作成
          </a>
        </div>

        <SkillSheetGuide showTitle={false} withWrapper={false} showWorkHistoryGuide />

        <div className="guide-page-back">
          <a href={`${process.env.PUBLIC_URL}/`} className="guide-page-back-link">
            トップページに戻る
          </a>
        </div>
      </div>
    </div>
  );
}

export default GuidePage;
