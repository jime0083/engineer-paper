import React from 'react';

/**
 * トップページ（HomePage）のヒーローリード文。
 * requirements.md §4-2b（/about/ の「サービス概要」はトップのリード文（現行）を使う）に対応するため、
 * HomePage と AboutPage で文言を共有する唯一のソース。1文字も変更しないこと。
 *
 * <br /> を挟んだ2つの文（JSXの改行ルールにより2行目は1つの半角スペースで連結される）は、
 * 元の HomePage.js の home-hero-lead 内の記述とまったく同じ改行・空白にしている。
 * これにより、画面に表示されるテキストは常に元のHomePageと一致する。
 */
function HomeLeadText() {
  return (
    <>
      一度作れば ボタン1つで PDF・Word・Excel すべての形式で保存。
      <br />
      会社や営業ごとに違うフォーマットに合わせて作り直す手間をなくします。
      無料・登録不要 転職の営業もありません。
    </>
  );
}

export default HomeLeadText;
