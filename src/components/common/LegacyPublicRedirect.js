import { useEffect } from 'react';

/**
 * 旧ハッシュURL（例: #/terms）から、通常URLの公開ページ（例: /terms/）へ転送する。
 * HashRouter 内の Route の element として使う。
 *
 * props:
 * - to: 転送先のURL（${process.env.PUBLIC_URL}/... で呼び出し側が組み立てる）
 */
function LegacyPublicRedirect({ to }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);

  return null;
}

export default LegacyPublicRedirect;
