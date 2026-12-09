import TermsPage from '../pages/TermsPage';
import PrivacyPage from '../pages/PrivacyPage';
import GuidePage from '../pages/GuidePage';
import AboutPage from '../pages/AboutPage';
import ContactUsPage from '../pages/ContactUsPage';

/**
 * 公開ページ（通常URLで中身入りHTMLとして配信するページ）の一覧。
 * HashRouter の外（App.js の最上位）で location.pathname を見て振り分けるために使う。
 *
 * path は PUBLIC_URL を除いた・末尾スラッシュ無しの形式で書く（normalizePathname の戻り値と揃える）。
 */
export const PUBLIC_PAGES = [
  { path: '/terms', Component: TermsPage },
  { path: '/privacy', Component: PrivacyPage },
  { path: '/guide', Component: GuidePage },
  { path: '/about', Component: AboutPage },
  { path: '/contact', Component: ContactUsPage },
];

/**
 * location.pathname から PUBLIC_URL の部分を取り除き、末尾のスラッシュを正規化する。
 * 例: PUBLIC_URL が "" のとき "/terms/" → "/terms"、"/terms" → "/terms"、"/" → "/"
 */
export function normalizePathname(pathname) {
  const publicUrl = process.env.PUBLIC_URL || '';
  let normalized = pathname;

  if (publicUrl && normalized.startsWith(publicUrl)) {
    normalized = normalized.slice(publicUrl.length);
  }

  if (!normalized.startsWith('/')) {
    normalized = `/${normalized}`;
  }

  if (normalized.length > 1 && normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }

  return normalized;
}

/**
 * 現在の pathname に一致する公開ページ定義を返す。一致しなければ undefined。
 */
export function findPublicPage(pathname) {
  const normalized = normalizePathname(pathname);
  return PUBLIC_PAGES.find((page) => page.path === normalized);
}
