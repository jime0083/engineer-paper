import React from 'react';
import './Footer.css';

/**
 * フッターコンポーネント
 * 1段目に新設ページ（書き方ガイド・運営者情報・お問い合わせ）、
 * 2段目に既存ページ（利用規約・プライバシーポリシー）へのリンクを表示
 *
 * いずれも通常URL（/guide/, /about/, /contact/, /terms/, /privacy/）で配信する公開ページのため、
 * HashRouter の中・外のどちらから表示されても動くよう react-router の <Link> ではなく
 * ${process.env.PUBLIC_URL}/... への通常の <a> リンクにする。
 *
 * props:
 * - isHome: トップページかどうか。トップでは上端のグラデーション帯を出さない
 *   （下部CTAの上端に同じ帯があり、モックA では重複させない仕様のため）
 */
function Footer({ isHome = false }) {
  return (
    <footer className={`footer ${isHome ? 'footer--home' : ''}`}>
      <div className="footer-container">
        <nav className="footer-nav">
          <a href={`${process.env.PUBLIC_URL}/guide/`} className="footer-link">
            書き方ガイド
          </a>
          <span className="footer-separator">|</span>
          <a href={`${process.env.PUBLIC_URL}/about/`} className="footer-link">
            運営者情報
          </a>
          <span className="footer-separator">|</span>
          <a href={`${process.env.PUBLIC_URL}/contact/`} className="footer-link">
            お問い合わせ
          </a>
        </nav>
        <nav className="footer-nav">
          <a href={`${process.env.PUBLIC_URL}/terms/`} className="footer-link">
            利用規約
          </a>
          <span className="footer-separator">|</span>
          <a href={`${process.env.PUBLIC_URL}/privacy/`} className="footer-link">
            プライバシーポリシー
          </a>
        </nav>
        <p className="footer-copyright">
          &copy; 2026 スキルシートメーカー
        </p>
      </div>
    </footer>
  );
}

export default Footer;
