// @ts-check
const { test, expect } = require('@playwright/test');

/**
 * 入力画面（#/step/1・#/preview）を直接開いたときに、
 * build/index.html に書き出されたトップの本文（見出し）が一瞬も見えないことを確認する
 * （problem.txt 問題#29・progress.txt 27.5b）。
 *
 * build/index.html はトップページの本文入り静的HTMLのため、#/step/1 等を直接開くと
 * サーバーからはそのHTML（トップの見出しを含む）が返る。public/index.html の
 * インラインscript/styleが、URLのハッシュが入力画面のもの（#/ で始まり #/ 単体ではない）の
 * ときだけ #root を隠し、React の描画完了後（src/App.js のuseEffect）に表示に戻す。
 *
 * クラスを外すタイミングは固定時間（旧実装の4秒）ではなく、
 *   1. 失敗時: 同一オリジンのJSバンドル（/static/js/配下）の読み込みエラーを検知して即解除
 *   2. 保険: window の load イベントから短い猶予（1.5秒）を置いても残っていれば解除
 * の2つにしている（public/index.html 参照）。読み込みが遅いだけ（Regular 3G相当）では
 * 発火しないことをこのファイルで検証する。
 *
 * 計測方法: page.addInitScript でページの最初のスクリプトより前に監視用コードを仕込み、
 * 10ms間隔でトップの見出し（h1「スキルシートの面倒くさいから解放」）の
 * computed visibility を確認する（Playwright側からの往復ではなく、ページ内で高頻度に計測する）。
 */

const HOME_HEADING_TEXT = 'スキルシートの面倒くさいから解放';

/**
 * ページ内で、トップの見出しが一度でも「見える」状態になったかを監視するスクリプトを仕込む。
 * window.__sawHomeHeading に結果を記録する。
 */
async function watchHomeHeadingVisibility(page) {
  await page.addInitScript(
    ({ headingText }) => {
      window.__sawHomeHeading = false;
      const isActuallyVisible = (el) => {
        const style = window.getComputedStyle(el);
        if (style.visibility === 'hidden' || style.display === 'none') {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };
      const check = () => {
        const headings = document.querySelectorAll('h1');
        headings.forEach((heading) => {
          if (
            heading.textContent &&
            heading.textContent.replace(/\s+/g, '').includes(headingText) &&
            isActuallyVisible(heading)
          ) {
            window.__sawHomeHeading = true;
          }
        });
      };
      const intervalId = window.setInterval(check, 10);
      window.addEventListener('load', () => {
        // 読み込み完了後、少し経ったら監視を止める（無限に残さない）
        window.setTimeout(() => window.clearInterval(intervalId), 1000);
      });
    },
    { headingText: HOME_HEADING_TEXT }
  );
}

/**
 * React側（src/App.js のuseEffect）によるクラス除去が、実際の画面（入力フォーム）が
 * DOMに現れてから短時間で行われたことを検査するための計測を仕込む。
 * - window.__timing.formAppearedAt: input[name="lastName"] がDOMに現れた時刻
 * - window.__timing.classRemovedAt: html要素から app-initial-hidden クラスが外れた時刻
 *
 * App.js のクラス除去処理そのものを止めると、保険（load + 1.5秒）でしか外れなくなるため
 * formAppearedAt との差が大きくなり検出できる。index.html のクラス付与自体を止めると
 * クラスの除去（属性変更）が一度も発生せず classRemovedAt が null のまま検出できる。
 */
async function watchClassRemovalTiming(page) {
  await page.addInitScript(() => {
    window.__timing = { formAppearedAt: null, classRemovedAt: null };

    const recordFormAppeared = () => {
      if (window.__timing.formAppearedAt !== null) return;
      const el = document.querySelector('input[name="lastName"]');
      if (el) {
        window.__timing.formAppearedAt = performance.now();
      }
    };

    const startBodyObserver = () => {
      if (!document.body) {
        requestAnimationFrame(startBodyObserver);
        return;
      }
      const bodyObserver = new MutationObserver(recordFormAppeared);
      bodyObserver.observe(document.body, { childList: true, subtree: true });
      recordFormAppeared();
    };
    startBodyObserver();

    const recordClassRemoved = () => {
      if (
        window.__timing.classRemovedAt === null &&
        !document.documentElement.classList.contains('app-initial-hidden')
      ) {
        window.__timing.classRemovedAt = performance.now();
      }
    };
    // addInitScript はナビゲーションの極めて早い段階（document.documentElement が
    // まだ存在しない瞬間）で実行されることがあるため、存在するまで待ってから observe する
    // （存在しないまま observe すると例外が発生し、以降のコードが実行されない）
    const startHtmlObserver = () => {
      if (!document.documentElement) {
        requestAnimationFrame(startHtmlObserver);
        return;
      }
      const htmlObserver = new MutationObserver(recordClassRemoved);
      htmlObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class'],
      });
      recordClassRemoved();
    };
    startHtmlObserver();
  });
}

test.describe('入力画面を直接開いたときのトップのちらつき解消', () => {
  test('#/step/1 を直接開いても、トップの見出しが一度も見えず、最終的に入力フォームが表示される', async ({
    page,
  }) => {
    await watchHomeHeadingVisibility(page);

    await page.goto('/#/step/1');

    // 入力フォーム（プロフィール画面）が最終的に表示される
    await expect(page.locator('h2.step-page-title')).toHaveText('プロフィール');
    await expect(page.locator('input[name="lastName"]')).toBeVisible();

    const sawHomeHeading = await page.evaluate(() => window.__sawHomeHeading);
    expect(sawHomeHeading).toBe(false);

    // 最終的に#rootの非表示クラスも外れていること
    const isHidden = await page.evaluate(() =>
      document.documentElement.classList.contains('app-initial-hidden')
    );
    expect(isHidden).toBe(false);
  });

  test('#/preview を直接開いても、トップの見出しが一度も見えない', async ({ page }) => {
    await watchHomeHeadingVisibility(page);

    await page.goto('/#/preview');

    await expect(page.locator('h1.preview-title')).toHaveText('PDFプレビュー');

    const sawHomeHeading = await page.evaluate(() => window.__sawHomeHeading);
    expect(sawHomeHeading).toBe(false);
  });

  test('トップ（/）を開いたときは見出しが隠されない', async ({ page }) => {
    await watchHomeHeadingVisibility(page);

    await page.goto('/');

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible();

    const isHidden = await page.evaluate(() =>
      document.documentElement.classList.contains('app-initial-hidden')
    );
    expect(isHidden).toBe(false);
  });

  test('JSバンドルの読み込みがRegular 3G相当に遅くても、トップの見出しは見えず最終的に入力フォームが表示される', async ({
    page,
  }) => {
    test.setTimeout(45_000);
    await watchHomeHeadingVisibility(page);

    // main.*.js の応答を約7秒遅らせる（Regular 3G・約750kbpsでJS約640KBを読み込む相当）
    await page.route('**/static/js/main.*.js', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 7000));
      await route.continue();
    });

    await page.goto('/#/step/1');

    await expect(page.locator('input[name="lastName"]')).toBeVisible({ timeout: 30_000 });

    const sawHomeHeading = await page.evaluate(() => window.__sawHomeHeading);
    expect(sawHomeHeading).toBe(false);

    const isHidden = await page.evaluate(() =>
      document.documentElement.classList.contains('app-initial-hidden')
    );
    expect(isHidden).toBe(false);
  });

  test('JSバンドルの読み込みが失敗したときは、保険が働いてトップの本文が見える', async ({ page }) => {
    // main.*.js を失敗させる（ネットワークエラー）。この場合Reactは一切マウントできないため、
    // 静的HTMLに書き出されたトップの本文がそのまま見えることが「隠れたままにならない」の確認になる
    await page.route('**/static/js/main.*.js', (route) => route.abort('failed'));

    await page.goto('/#/step/1');

    await expect(
      page.locator('h1').filter({ hasText: HOME_HEADING_TEXT })
    ).toBeVisible({ timeout: 5_000 });

    const isHidden = await page.evaluate(() =>
      document.documentElement.classList.contains('app-initial-hidden')
    );
    expect(isHidden).toBe(false);
  });

  test('クラスの除去（src/App.jsの描画完了処理）は入力フォームの表示とほぼ同時に起きる', async ({
    page,
  }) => {
    await watchClassRemovalTiming(page);

    await page.goto('/#/step/1');
    await expect(page.locator('input[name="lastName"]')).toBeVisible();

    const timing = await page.evaluate(() => window.__timing);
    expect(timing.formAppearedAt).not.toBeNull();
    expect(timing.classRemovedAt).not.toBeNull();
    expect(Math.abs(timing.classRemovedAt - timing.formAppearedAt)).toBeLessThanOrEqual(300);
  });
});
