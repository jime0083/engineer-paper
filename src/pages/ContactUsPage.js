import React, { useEffect } from 'react';
import { CONTACT_FORM_URL } from '../config/contactFormConfig';
import './ContactUsPage.css';

const PAGE_TITLE = 'お問い合わせ | スキルシートメーカー';
const PAGE_DESCRIPTION = 'スキルシートメーカーへのお問い合わせを受け付けています。';

/**
 * 問い合わせページ（/contact/）
 * requirements.md §4-2b・§4-3 のとおり、説明1行＋Googleフォームを別タブで開くボタンを表示する。
 *
 * ファイル名は ContactUsPage（既存の src/pages/ContactPage.js は入力ステップ3「連絡先」画面であり、
 * この公開ページとは別物のため名前を分けている）。
 *
 * フォームURLが未設定（空文字）の場合はボタンを表示しない（requirements.md §4-2・§4-3）。
 */
function ContactUsPage() {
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
    <div className="contact-us-page">
      <div className="contact-us-page-container">
        <h1 className="contact-us-page-title">お問い合わせ</h1>

        <p className="contact-us-page-description">
          スキルシートメーカーへのご意見・ご要望・不具合のご報告は、下記のフォームからお送りください。
        </p>

        {CONTACT_FORM_URL && (
          <div className="contact-us-page-cta">
            <a
              className="button button--primary button--large"
              href={CONTACT_FORM_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              お問い合わせフォームを開く
            </a>
          </div>
        )}

        <div className="contact-us-page-back">
          <a href={`${process.env.PUBLIC_URL}/`} className="contact-us-page-back-link">
            トップページに戻る
          </a>
        </div>
      </div>
    </div>
  );
}

export default ContactUsPage;
