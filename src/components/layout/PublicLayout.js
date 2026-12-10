import React from 'react';
import Footer from './Footer';
import AdPlaceholder from './AdPlaceholder';
import { AD_ENABLED } from '../../config/adConfig';
import './MainLayout.css';

/**
 * 公開ページ（HashRouter / FormProvider の外）用の最小レイアウト。
 * MainLayout の「トップページ以外」の見た目（左右・下部の広告枠＋フッター。ヘッダー無し）と同じにする。
 * useLocation（react-router）や useFormContext に依存しないため、
 * Router・Provider の外でも使える。
 */
function PublicLayout({ children }) {
  return (
    <div className={`main-layout ${AD_ENABLED ? 'main-layout--with-ads' : ''}`}>
      <div className="main-body">
        <AdPlaceholder position="left" />
        <main className="main-content">{children}</main>
        <AdPlaceholder position="right" />
      </div>
      <AdPlaceholder position="bottom" />
      <Footer />
    </div>
  );
}

export default PublicLayout;
