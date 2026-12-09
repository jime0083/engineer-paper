/**
 * 問い合わせ（/contact/）ページで別タブで開くGoogleフォームのURL。
 * requirements.md §4-2（2026-12-10 ユーザー共有。ログインなしで開けることを確認済み）。
 *
 * 値を変更する場合はここだけを修正すればよい（複数箇所にURLを書かない）。
 * 空文字（''）の場合は、ContactUsPage はフォームを開くボタンを表示しない。
 */
export const CONTACT_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLSeKL4OqoBMbmy6VhMylu8LiSg5bjbmZNYIoXDniSIyhSRqHyQ/viewform?usp=publish-editor';
