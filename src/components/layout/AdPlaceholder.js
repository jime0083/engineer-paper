import React from 'react';
import { AD_ENABLED } from '../../config/adConfig';
import './AdPlaceholder.css';

/**
 * 広告プレースホルダーコンポーネント
 * Google AdSense広告を表示するためのプレースホルダー
 * position: 'left' | 'right' | 'bottom'
 *
 * requirements.md §4-2・problem.txt 問題#16: 広告コードが未設定（AD_ENABLED=false）の間は
 * 何も描画しない（DOMに出さない）。中身の無い広告枠は制作中に見えAdSenseの審査上不利なため。
 */
function AdPlaceholder({ position }) {
  if (!AD_ENABLED) {
    return null;
  }

  const classNames = `ad-placeholder ad-${position}`;

  return (
    <aside className={classNames}>
      <div className="ad-content">
        {/* Google AdSense広告コードをここに挿入 */}
        <span className="ad-label">広告</span>
      </div>
    </aside>
  );
}

export default AdPlaceholder;
