import React from 'react';
import AdPlaceholder from '../layout/AdPlaceholder';
import './SkillSheetGuide.css';

/**
 * スキルシートの書き方ガイドコンポーネント
 * 全ページの下部に常時表示される有用なコンテンツ
 * main-bodyと同じflex構造（広告+コンテンツ+広告）を使用
 *
 * props:
 * - showTitle: true の場合のみ内部の見出し（h2「スキルシートの書き方」）を表示する。
 *   /guide/（GuidePage）のように呼び出し側が同じ文言の h1 を既に出している場合は
 *   false を指定して見出しの重複を避ける（文言自体は変更しない）
 * - withWrapper: true の場合は従来どおり広告枠を含む outer セクション
 *   （skill-sheet-guide / skill-sheet-guide-body / AdPlaceholder）で囲む。
 *   false の場合はコンテンツ部分のみを返す（呼び出し側が既に広告枠・カードを
 *   用意している /guide/ での埋め込み表示用）
 * - showWorkHistoryGuide: true の場合のみ「職務経歴の書き方」セクション
 *   （docs/content/guide-work-history.md。requirements.md §4-2・problem.txt 問題#32）を
 *   「書き方のコツ」と「よくある質問」の間に表示する。書き方ページ（/guide/）だけに
 *   表示するための出し分けで、入力ステップ下（MainLayout）の表示は変えない（既定値 false）
 */
function SkillSheetGuide({ showTitle = true, withWrapper = true, showWorkHistoryGuide = false }) {
  const titleElement = showTitle ? (
    <h2 className="skill-sheet-guide-title">スキルシートの書き方</h2>
  ) : null;

  const content = (
    <>
      {titleElement}

      <div className="skill-sheet-guide-content">
          <div className="guide-section">
            <h3 className="guide-section-title">スキルシートとは？</h3>
            <p className="guide-section-text">
              スキルシートは、ITエンジニアが自身の技術スキルや職務経歴をまとめた書類です。
              転職活動や案件参画時に、あなたの技術力や経験を採用担当者やクライアントに伝えるための重要な資料となります。
              履歴書や職務経歴書とは異なり、より技術的な詳細に焦点を当てた内容が求められます。
            </p>
          </div>

          <div className="guide-section">
            <h3 className="guide-section-title">書き方のコツ</h3>
            <div className="guide-tips">
              <div className="guide-tip-wrapper">
                <div className="guide-tip-image">
                  <img src={`${process.env.PUBLIC_URL}/images/tip1.png`} alt="具体的な数値を入れる例" />
                </div>
                <div className="guide-tip">
                  <div className="guide-tip-number">1</div>
                  <div className="guide-tip-content">
                    <h4 className="guide-tip-title">具体的な数値を入れる</h4>
                    <p className="guide-tip-text">
                      「Webアプリケーション開発」ではなく「月間10万PVのECサイト開発」のように、
                      規模や成果を数値で表現しましょう。数値があると説得力が増します。
                    </p>
                  </div>
                </div>
              </div>

              <div className="guide-tip-wrapper">
                <div className="guide-tip-image">
                  <img src={`${process.env.PUBLIC_URL}/images/tip2.png`} alt="担当した役割を明確にする例" />
                </div>
                <div className="guide-tip">
                  <div className="guide-tip-number">2</div>
                  <div className="guide-tip-content">
                    <h4 className="guide-tip-title">担当した役割を明確に</h4>
                    <p className="guide-tip-text">
                      チーム開発の場合、自分が何を担当したのかを明確に記載します。
                      「設計から実装まで担当」「バックエンドAPIの実装を担当」など、
                      具体的な役割を書くことで、あなたのスキルレベルが伝わります。
                    </p>
                  </div>
                </div>
              </div>

              <div className="guide-tip">
                <div className="guide-tip-number">3</div>
                <div className="guide-tip-content">
                  <h4 className="guide-tip-title">最新のスキルを上位に</h4>
                  <p className="guide-tip-text">
                    スキル一覧では、現在メインで使用している技術や、
                    これから伸ばしていきたいスキルを上位に配置しましょう。
                    採用担当者は上から順に見ることが多いです。
                  </p>
                </div>
              </div>

              <div className="guide-tip">
                <div className="guide-tip-number">4</div>
                <div className="guide-tip-content">
                  <h4 className="guide-tip-title">経験年数は正確に</h4>
                  <p className="guide-tip-text">
                    各技術の経験年数は正確に記載しましょう。
                    実務経験と学習経験は分けて考え、実務で使用した期間を基準にすると良いでしょう。
                    誇張は面接で困ることになります。
                  </p>
                </div>
              </div>

              <div className="guide-tip-wrapper">
                <div className="guide-tip-image">
                  <img src={`${process.env.PUBLIC_URL}/images/tip5.png`} alt="自己PRは具体的にする例" />
                </div>
                <div className="guide-tip">
                  <div className="guide-tip-number">5</div>
                  <div className="guide-tip-content">
                    <h4 className="guide-tip-title">自己PRは具体的に</h4>
                    <p className="guide-tip-text">
                      「コミュニケーション能力が高い」などの抽象的な表現ではなく、
                      「週1回のチームMTGでファシリテーターを担当」のように、
                      具体的なエピソードを交えて書くと印象に残ります。
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {showWorkHistoryGuide && (
            <div className="guide-section">
              <h3 className="guide-section-title">職務経歴の書き方</h3>
              <p className="guide-section-text">職務経歴は、採用担当者や営業担当者が「この人に何を任せられるか」を判断するための、スキルシートの中心となる項目です。スキルシートメーカーでは、1つのプロジェクトを「概要」「担当範囲」「業務内容」「担当工程」の4つに分けて記入します。項目を分けることで、読み手が必要な情報をすぐに見つけられます。</p>

              <div className="guide-work-history-subsections">
                <div className="guide-subsection">
                  <h4 className="guide-subsection-title">概要の書き方</h4>
                  <p className="guide-subsection-text">プロジェクトの目的や全体像を、1〜2文で書きます。誰に向けたどんなシステムかが伝わるようにしましょう。業界やサービスの種類、規模を入れると、イメージが伝わりやすくなります。</p>
                  <p className="guide-example"><strong>記入例：</strong>物流会社向け在庫管理システムのリニューアル。全国20拠点の在庫をリアルタイムで共有できるWebシステムを開発。</p>
                </div>

                <div className="guide-subsection">
                  <h4 className="guide-subsection-title">担当範囲の書き方</h4>
                  <p className="guide-subsection-text">プロジェクト全体のうち、あなたが受け持った範囲を書きます。チームで開発した場合でも、自分がどこを担当したかを明確にすることが大切です。</p>
                  <p className="guide-example"><strong>記入例：</strong>入出庫管理機能の設計と開発。画面設計書とテスト仕様書の作成。</p>
                </div>

                <div className="guide-subsection">
                  <h4 className="guide-subsection-title">業務内容の書き方</h4>
                  <p className="guide-subsection-text">担当範囲の中で、実際に行った作業を具体的に書きます。数字（画面数・期間・改善の結果など）を入れると、仕事の量や成果が伝わります。</p>
                  <p className="guide-example"><strong>記入例：</strong>入出庫画面など約15画面をReactで実装し、APIとの連携を担当。一覧表示の処理を見直し、表示時間を約3秒から1秒に短縮。</p>
                </div>

                <div className="guide-subsection">
                  <h4 className="guide-subsection-title">担当工程の選び方</h4>
                  <p className="guide-subsection-text">要件定義から保守・運用までの7つの工程から、担当したものをすべて選びます。上流工程（要件定義・基本設計）の経験は、設計やリーダーの役割を任せられるかの判断材料になります。テストや運用まで担当した場合は、それも漏れなく選びましょう。</p>
                  <ul className="guide-work-history-list">
                    <li>要件定義：お客様の要望を聞き取り、システムに必要な機能を決める工程</li>
                    <li>基本設計：画面や機能の全体の仕組みを決める工程</li>
                    <li>詳細設計：プログラムの作り方を細かく決める工程</li>
                    <li>実装・単体：プログラムを作り、部品ごとに動作を確かめる工程</li>
                    <li>結合テスト：部品を組み合わせて、正しく動くかを確かめる工程</li>
                    <li>総合テスト：システム全体が要件どおりに動くかを確かめる工程</li>
                    <li>保守・運用：リリース後に、不具合の修正や改善を行う工程</li>
                  </ul>
                </div>

                <div className="guide-subsection">
                  <h4 className="guide-subsection-title">書くときの注意</h4>
                  <ul className="guide-work-history-list">
                    <li>お客様の会社名やサービス名など、守秘義務のある情報は書かないようにしましょう。「大手EC企業」のように、業界や規模で表すと安心です。</li>
                    <li>概要と担当範囲は60文字・3行、業務内容は200文字・7行までです。要点をしぼって、読みやすく書きましょう。</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          <div className="guide-section">
            <h3 className="guide-section-title">よくある質問</h3>
            <div className="guide-faq">
              <div className="guide-faq-item">
                <h4 className="guide-faq-question">Q. スキルシートと職務経歴書の違いは？</h4>
                <p className="guide-faq-answer">
                  A. 職務経歴書は経歴全体を時系列で記載しますが、スキルシートは技術スキルに特化した書類です。
                  使用技術、開発環境、担当フェーズなど、より技術的な詳細を記載します。IT業界では両方求められることが多いです。
                </p>
              </div>

              <div className="guide-faq-item">
                <h4 className="guide-faq-question">Q. 守秘義務のあるプロジェクトはどう書けばいい？</h4>
                <p className="guide-faq-answer">
                  A. クライアント名や具体的なサービス名は伏せて、「大手EC企業」「金融系システム」のように業界や規模感で表現しましょう。
                  技術スタックや担当した役割は記載しても問題ないケースがほとんどです。
                </p>
              </div>

              <div className="guide-faq-item">
                <h4 className="guide-faq-question">Q. 資格は必ず書くべきですか？</h4>
                <p className="guide-faq-answer">
                  A. IT関連の資格（基本情報技術者、AWS認定など）は積極的に記載しましょう。
                  応募する職種に関連する資格があれば、スキルの証明として有効です。
                </p>
              </div>
            </div>
          </div>
      </div>
    </>
  );

  if (!withWrapper) {
    return content;
  }

  return (
    <section className="skill-sheet-guide">
      <div className="skill-sheet-guide-body">
        <AdPlaceholder position="left" />
        <div className="skill-sheet-guide-container">{content}</div>
        <AdPlaceholder position="right" />
      </div>
    </section>
  );
}

export default SkillSheetGuide;
