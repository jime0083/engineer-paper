import React, { useEffect } from 'react';
import HomeLeadText from '../components/common/HomeLeadText';
import './AboutPage.css';

const PAGE_TITLE = '運営者情報 | スキルシートメーカー';
const PAGE_DESCRIPTION = 'スキルシートメーカーの運営者情報です。';

/**
 * 運営者情報ページ（/about/）
 * requirements.md §4-2b・§4-3 のとおり、サービス名・運営者・サービス概要・
 * お問い合わせへのリンクを表示する。
 * 「サービス概要」はトップページ（HomePage）のリード文（現行）をそのまま使う
 * （HomeLeadText として共有しているため1文字も変わらない）。
 */
function AboutPage() {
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
    <div className="about-page">
      <div className="about-page-container">
        <h1 className="about-page-title">運営者情報</h1>

        <dl className="about-page-list">
          <div className="about-page-item">
            <dt className="about-page-term">サービス名</dt>
            <dd className="about-page-desc">スキルシートメーカー</dd>
          </div>

          <div className="about-page-item">
            <dt className="about-page-term">運営者</dt>
            <dd className="about-page-desc">jime0083</dd>
          </div>

          <div className="about-page-item">
            <dt className="about-page-term">サービス概要</dt>
            <dd className="about-page-desc">
              <HomeLeadText />
            </dd>
          </div>

          <div className="about-page-item">
            <dt className="about-page-term">お問い合わせ</dt>
            <dd className="about-page-desc">
              <a
                className="about-page-link"
                href={`${process.env.PUBLIC_URL}/contact/`}
              >
                お問い合わせフォーム
              </a>
            </dd>
          </div>
        </dl>

        <div className="about-page-back">
          <a href={`${process.env.PUBLIC_URL}/`} className="about-page-back-link">
            トップページに戻る
          </a>
        </div>
      </div>
    </div>
  );
}

export default AboutPage;
