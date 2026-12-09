import React from 'react';
import './Footer.css';

/**
 * フッターコンポーネント
 * 利用規約・プライバシーポリシーへのリンクを表示
 *
 * 利用規約・プライバシーポリシーは通常URL（/terms/, /privacy/）で配信する公開ページのため、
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
