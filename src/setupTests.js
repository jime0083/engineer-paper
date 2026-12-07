// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// react-router-dom（react-router 7系）の内部コードが読み込み時に
// TextEncoder/TextDecoder を参照するが、react-scripts 5 内包の
// jest-environment-jsdom（旧版）はこれらをグローバルに用意しないため、
// Node標準の util から補う（問題#18 参照）。
import { TextEncoder, TextDecoder } from 'util';

if (typeof global.TextEncoder === 'undefined') {
  global.TextEncoder = TextEncoder;
}
if (typeof global.TextDecoder === 'undefined') {
  global.TextDecoder = TextDecoder;
}

// jsdom は window.scrollTo を実装していないため、呼び出すと
// 「Not implemented: window.scrollTo」で例外になる（問題#20）。
// src/components/common/ScrollToTop.js がルート変更時に呼ぶため、
// テスト環境のみ何もしない関数に置き換える（アプリコードは変更しない）。
window.scrollTo = jest.fn();

// jsdom は window.matchMedia を実装していないため「is not a function」で
// 例外になる。src/components/common/Reveal.js が
// prefers-reduced-motion の判定に使うため、テスト環境のみ最小限の
// モックを用意する（アプリコードは変更しない）。
// react-scripts の jest 設定は resetMocks: true がデフォルトのため、
// jest.fn().mockImplementation(...) は各テスト前に実装がリセットされて
// しまう。そのため jest.fn() ではない通常の関数で用意する。
if (typeof window.matchMedia !== 'function') {
  window.matchMedia = function matchMedia(query) {
    return {
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    };
  };
}

// jsdom は IntersectionObserver を実装していないため
// 「IntersectionObserver is not defined」になる。Reveal.js が
// ビューポート検知に使うため、テスト環境のみ最小限のモックを用意する
// （アプリコードは変更しない）。
if (typeof global.IntersectionObserver === 'undefined') {
  global.IntersectionObserver = class IntersectionObserver {
    observe() {}

    unobserve() {}

    disconnect() {}
  };
}
