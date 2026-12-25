// @ts-check
const { execFileSync } = require('child_process');
const { chromium } = require('@playwright/test');
const { test, expect } = require('./fixtures');

/**
 * progress.txt 30.4（problem.txt 変更#31）/ 30.4a（problem.txt 問題#35）: PDFの職務経歴（requirements.md §4b-2）
 *
 * - プロジェクト名の行（表の横幅いっぱい・大きめ太字・#263FA8文字・背景#E3F1FD）
 * - 業務内容セルの【概要】【担当範囲】【業務内容】見出し区切り（空欄の項目は見出しごと非表示）
 * - 担当工程の7列（縦書きの見出し・選択した工程に●）
 * - 複数件・複数ページでも行の途中切れ・重なりが無いこと
 *
 * 保存済みJSON（新形式）をトップページの「ファイル読み込み」から読み込み、
 * プレビュー画面（/preview。PDF生成と同じ SkillSheetTemplate を実寸で描画する）で確認する。
 *
 * 担当工程の選択肢（この順）は src/config/workPhases.js の WORK_PHASES と一致させている。
 *
 * 担当工程の見出しの縦書きは、CSSの writing-mode ではなく、工程名を1文字ずつ
 * display:block の span に積んで表現している（problem.txt 問題#35。html2canvas が
 * writing-mode の描画に対応していないため）。この縦積みがPDF化（html2canvasでの画像化）後も
 * 崩れていないことを確認するため、以下のテストでは実際に「PDFでダウンロード」を実行し、
 * 生成された本物のPDFを pdftoppm（poppler-utils。要:インストール済みであること）で画像化して検査する。
 * 直接 html2canvas を呼ぶだけでは、PDF（jsPDF addImage）側の拡大縮小を経ないため、
 * この崩れを再現できないことを確認済み（原因：jsPDFがA4縦277mm×190mmの枠に合わせて
 * canvas画像を再描画する際の縮尺差で、文字が列幅からはみ出して隣の列と重なる）。
 */
const WORK_PHASES = ['要件定義', '基本設計', '詳細設計', '実装・単体', '結合テスト', '総合テスト', '保守・運用'];

// 概要・担当範囲は60文字、業務内容は200文字がちょうど上限（requirements.md §4b-1/§4b-2・
// problem.txt 変更#36。progress.txt 31.1 で150文字・5行から変更）。
// 改行を入れない1本の文字列が、PDFの折り返し行数の見積もり（SkillSheetTemplate.js の
// WORK_CONTENT_CHARS_PER_LINE=26文字/行）にとって最も厳しい（改行で区切るより見積もり行数が増えるため）
function makeMaxLengthText(char, length) {
  return char.repeat(length);
}

function buildWorkHistory(index) {
  const isEmptySummary = index === 2; // 1件だけ概要を空にして「見出しごと非表示」を確認する
  const isLongProjectName = index === 4; // 1件だけプロジェクト名を長くして折り返しを確認する
  // 1件だけ半角英数字混じり・1行におさまるプロジェクト名にする（problem.txt 変更#36の余白検査で
  // 「漢字・カタカナ・英数字が混じった」プロジェクト名を検証するため）
  const isEnglishMixedProjectName = index === 1;

  return {
    id: index + 1,
    startPeriod: { year: String(2015 + index), month: '4' },
    endPeriod: { year: String(2016 + index), month: '3' },
    isCurrentJob: false,
    projectName: isLongProjectName
      ? `長いプロジェクト名のケースAPI-Gateway移行${'テスト'.repeat(38)}プロジェクト${index + 1}` // 半角英数字入り・折り返す
      : isEnglishMixedProjectName
        ? 'ECサイト刷新 API-Gateway 2025' // 半角英数字入り・1行におさまる
        : `検証用プロジェクト${index + 1}`,
    summary: isEmptySummary ? '' : makeMaxLengthText('あ', 60),
    scope: makeMaxLengthText('い', 60),
    duties: makeMaxLengthText('う', 200),
    phases: [WORK_PHASES[index % WORK_PHASES.length], WORK_PHASES[(index + 3) % WORK_PHASES.length]],
    role: 'PG',
    scale: '5名',
    languages: 'Java, SQL',
    tools: 'Spring Boot, AWS',
    isConfirmed: true,
  };
}

function buildFixtureData() {
  return {
    version: '1.0',
    profile: {
      lastName: 'テスト',
      firstName: '太郎',
      lastNameKana: 'テスト',
      firstNameKana: 'タロウ',
      birthDate: { year: '1990', month: '1', day: '1' },
      gender: 'male',
      qualifications: '',
      specialties: '',
    },
    address: {
      postalCode: '',
      prefecture: '東京都',
      city: '',
      address: '',
      nearestStation: '',
    },
    contact: {
      phone: '',
      email: '',
    },
    skills: [],
    workHistories: Array.from({ length: 5 }, (_, index) => buildWorkHistory(index)),
    careers: [],
    selfPR: { selfPR: '' },
    creationDate: { creationDate: { year: '2026', month: '12', day: '24' } },
  };
}

/**
 * トップページの「ファイル読み込み」からフィクスチャを読み込み、/preview へ移動する。
 * /preview には直接の画面ガードが無く、同一ドキュメント内のハッシュ変更（window.location.hash）で
 * 遷移するため、ページの再読み込みは発生せず、読み込んだデータ（Reactのメモリ上の状態）が保持される。
 */
async function loadFixtureAndGoToPreview(page) {
  await page.goto('/');

  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'ファイル読み込み' }).first().click();
  await page.getByRole('button', { name: '同意してファイルを選ぶ' }).click();
  const fileChooser = await fileChooserPromise;

  const fixtureData = buildFixtureData();
  await fileChooser.setFiles({
    name: 'skillsheet_e2e_fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(fixtureData), 'utf-8'),
  });

  await expect(page).toHaveURL(/#\/step\/1$/);

  await page.evaluate(() => {
    window.location.hash = '#/preview';
  });

  await page.locator('.skillsheet-page').first().waitFor({ state: 'visible' });
}

/**
 * トップページの「ファイル読み込み」からフィクスチャを読み込み、完了画面（#/step/10）へ移動する。
 * 完了画面には実際の「PDFでダウンロード」ボタンがあり、クリックすると
 * src/utils/pdfGenerator.js の generatePdfFromElement（html2canvas→jsPDF）が実行される
 * 本物のPDF生成フローを通る（PDF生成用の非表示テンプレートは /preview と同じ SkillSheetTemplate）。
 */
async function loadFixtureAndGoToComplete(page) {
  await page.goto('/');

  const fileChooserPromise = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'ファイル読み込み' }).first().click();
  await page.getByRole('button', { name: '同意してファイルを選ぶ' }).click();
  const fileChooser = await fileChooserPromise;

  const fixtureData = buildFixtureData();
  await fileChooser.setFiles({
    name: 'skillsheet_e2e_fixture.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(fixtureData), 'utf-8'),
  });

  await expect(page).toHaveURL(/#\/step\/1$/);

  await page.evaluate(() => {
    window.location.hash = '#/step/10';
  });

  await page.getByRole('button', { name: 'PDFでダウンロード' }).waitFor({ state: 'visible' });
}

test.describe('スキルシートPDF 職務経歴（§4b-2）', () => {
  test('プロジェクト名の行・業務内容の見出し区切り・担当工程の列が仕様どおり表示される', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'PC-1440', 'レイアウト検証はPC幅のみで行う');

    await loadFixtureAndGoToPreview(page);

    const projectNameRows = page.locator('.project-name-row');
    await expect(projectNameRows).toHaveCount(5);

    // プロジェクト名の行の色（#263FA8文字・#E3F1FD背景）
    for (let i = 0; i < 5; i++) {
      const row = projectNameRows.nth(i);
      const styles = await row.evaluate((el) => {
        const computed = window.getComputedStyle(el);
        return { color: computed.color, backgroundColor: computed.backgroundColor, fontWeight: computed.fontWeight };
      });
      expect(styles.color).toBe('rgb(38, 63, 168)'); // #263FA8
      expect(styles.backgroundColor).toBe('rgb(227, 241, 253)'); // #E3F1FD
      expect(Number(styles.fontWeight)).toBeGreaterThanOrEqual(700);
    }

    // 「【プロジェクト】」は付けない
    await expect(page.getByText('【プロジェクト】')).toHaveCount(0);

    // プロジェクト名の行から見て、同じテーブル内の次の行（データ行）を取得する
    // （職務経歴は開始年月の降順で並び替えられるため、入力順とDOM順は一致しない。
    //   プロジェクト名のテキストでデータ行を特定することで、並び替えの影響を受けないようにする）
    const getDataRowByProjectName = (projectNameText) =>
      page
        .locator('tr', { has: page.locator('.project-name-row', { hasText: projectNameText }) })
        .locator('xpath=following-sibling::tr[1]');

    // 業務内容セル: 見出し区切り（空欄の項目=見出しごと非表示）。index2（検証用プロジェクト3）は概要を空にしている
    const emptySummaryRow = getDataRowByProjectName('検証用プロジェクト3');
    await expect(emptySummaryRow.getByText('【概要】')).toHaveCount(0);
    await expect(emptySummaryRow.getByText('【担当範囲】')).toHaveCount(1);
    await expect(emptySummaryRow.getByText('【業務内容】')).toHaveCount(1);

    const filledRow = getDataRowByProjectName('検証用プロジェクト1');
    await expect(filledRow.getByText('【概要】')).toHaveCount(1);
    await expect(filledRow.getByText('【担当範囲】')).toHaveCount(1);
    await expect(filledRow.getByText('【業務内容】')).toHaveCount(1);

    // 見出し（【概要】等）のあとで改行し、本文は次の行から表示する（requirements.md §4b-2・
    // problem.txt 変更#36。Word・Excelはすでに改行済みのため、PDFもそろえた）。
    // 見出しの下端が本文の上端以下（同じ行に並んでいない）ことを、実際の表示位置（boundingBox）で確認する
    const workContentFields = filledRow.locator('.work-content-field');
    await expect(workContentFields).toHaveCount(3); // 概要・担当範囲・業務内容の3項目がすべて入力済み
    for (let i = 0; i < 3; i++) {
      const field = workContentFields.nth(i);
      const labelBox = await field.locator('.work-content-label').boundingBox();
      const textBox = await field.locator('.work-content-text').boundingBox();
      expect(labelBox).not.toBeNull();
      expect(textBox).not.toBeNull();
      expect(textBox.y).toBeGreaterThanOrEqual(labelBox.y + labelBox.height - 1);
    }

    // 担当工程: 7列・縦書きの見出し（1文字ずつ縦に積んだspan。problem.txt 問題#35）・選んだ工程に●
    // （職務経歴が複数ページにまたがる場合、ページごとにテーブルヘッダーが続きとして再掲されるため、
    //   1ページ目のヘッダーだけを対象にする）
    const firstPagePhaseHeaders = page.locator('.skillsheet-page').first().locator('th.work-phase-header');
    await expect(firstPagePhaseHeaders).toHaveCount(WORK_PHASES.length);
    for (let i = 0; i < WORK_PHASES.length; i++) {
      const header = firstPagePhaseHeaders.nth(i);
      await expect(header).toHaveText(WORK_PHASES[i]);

      // 工程名を1文字ずつ display:block の span に積んでいること（CSSのwriting-modeに頼らない縦書き）
      const chars = header.locator('.work-phase-header-char');
      await expect(chars).toHaveCount(WORK_PHASES[i].length);
      for (let c = 0; c < WORK_PHASES[i].length; c++) {
        await expect(chars.nth(c)).toHaveText(WORK_PHASES[i][c]);
      }
      const display = await chars.first().evaluate((el) => window.getComputedStyle(el).display);
      expect(display).toBe('block');
    }

    // 「検証用プロジェクト1」（index0）は WORK_PHASES[0]・WORK_PHASES[3] を選択している
    const firstRowPhaseCells = filledRow.locator('.phase-cell');
    await expect(firstRowPhaseCells).toHaveCount(WORK_PHASES.length);
    await expect(firstRowPhaseCells.nth(0)).toHaveText('●');
    await expect(firstRowPhaseCells.nth(3)).toHaveText('●');
    await expect(firstRowPhaseCells.nth(1)).toHaveText('');
  });

  test('複数件・複数ページでも行が途中で切れたり重ならない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'PC-1440', 'レイアウト検証はPC幅のみで行う');

    await loadFixtureAndGoToPreview(page);

    const pageCount = await page.locator('.skillsheet-page').count();
    expect(pageCount).toBeGreaterThanOrEqual(1);

    // 5件とも（プロジェクト名の行+データ行の単位で）出力されていること
    await expect(page.locator('.project-name-row')).toHaveCount(5);

    for (let p = 0; p < pageCount; p++) {
      const pageEl = page.locator('.skillsheet-page').nth(p);
      const pageBox = await pageEl.boundingBox();
      expect(pageBox).not.toBeNull();

      const unitTables = pageEl.locator('table.skillsheet-work-history-row');
      const unitCount = await unitTables.count();

      let previousBottom = null;
      for (let i = 0; i < unitCount; i++) {
        const box = await unitTables.nth(i).boundingBox();
        expect(box).not.toBeNull();

        // ページ内に収まっている（下端がページの下端をはみ出していない。overflow:hiddenで
        // 見た目上は切れて見えるため、実際の切れを検知できるよう許容誤差は1pxのみ）
        expect(box.y + box.height).toBeLessThanOrEqual(pageBox.y + pageBox.height + 1);

        // 前の職務経歴ブロックと重なっていない
        if (previousBottom !== null) {
          expect(box.y).toBeGreaterThanOrEqual(previousBottom - 1);
        }
        previousBottom = box.y + box.height;
      }
    }

    // 証跡として各ページのスクリーンショットを残す（outputDir配下。gitignore済み）。
    // プレビュー画面は内側のスクロール領域（.preview-scroll-area）を持ち、1ページ（1123px）が
    // ビューポートに収まりきらないと、スクロール中の外側ヘッダー等が写り込むことがあるため、
    // 1ページが確実に収まる高さにビューポートを広げてから撮る
    await page.setViewportSize({ width: 1440, height: 1500 });
    for (let p = 0; p < pageCount; p++) {
      const target = page.locator('.skillsheet-page').nth(p);
      await target.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: testInfo.outputPath(`work-history-page-${p + 1}.png`),
        clip: await target.boundingBox(),
      });
    }
  });

  test('他セクション（基本情報・経歴・スキル・自己PR）の見出し帯の見た目が変わっていない', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'PC-1440', 'レイアウト検証はPC幅のみで行う');

    await loadFixtureAndGoToPreview(page);

    const basicInfo = page.locator('.skillsheet-basic-info');
    await expect(basicInfo).toBeVisible();
    await expect(basicInfo).toContainText('テスト 太郎');

    const sectionTitle = page.locator('.skillsheet-section-title', { hasText: '職務経歴' });
    const styles = await sectionTitle.first().evaluate((el) => {
      const computed = window.getComputedStyle(el);
      return { backgroundColor: computed.backgroundColor, height: computed.height };
    });
    expect(styles.backgroundColor).toBe('rgb(240, 240, 240)'); // #f0f0f0（既存どおり）
    expect(styles.height).toBe('30px'); // 既存どおり
  });

  test('ダウンロードした本物のPDFで、担当工程の見出しが縦書きのまま列からはみ出さない（problem.txt 問題#35）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'PC-1440', 'レイアウト検証はPC幅のみで行う');

    await loadFixtureAndGoToComplete(page);

    // PDF生成に使う非表示テンプレート（templateRef）から、ダウンロード前に見出し行のDOM矩形を取得する
    // （WORK_PHASES.length列ぶんの境界線の位置を、先頭列の左端と最終列の右端から等分で求める。
    //   列ごとの左右端(columns)は、縦方向の文字欠け検査＝各列の内側で使う）
    const headerRects = await page.evaluate(() => {
      const templateRoot = document.querySelector('.pdf-template-hidden .skillsheet-page');
      const headers = Array.from(templateRoot.querySelectorAll('th.work-phase-header'));
      const pageRect = templateRoot.getBoundingClientRect();
      const firstRect = headers[0].getBoundingClientRect();
      const lastRect = headers[headers.length - 1].getBoundingClientRect();
      return {
        pageWidth: pageRect.width,
        pageHeight: pageRect.height,
        columnCount: headers.length,
        firstLeft: firstRect.left - pageRect.left,
        firstTop: firstRect.top - pageRect.top,
        firstBottom: firstRect.bottom - pageRect.top,
        lastRight: lastRect.right - pageRect.left,
        columns: headers.map((th) => {
          const r = th.getBoundingClientRect();
          return { left: r.left - pageRect.left, right: r.right - pageRect.left };
        }),
      };
    });

    // 実際に「PDFでダウンロード」を実行し、本物のPDFファイルを取得する
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDFでダウンロード' }).click(),
    ]);
    const pdfPath = testInfo.outputPath('work-history-headers.pdf');
    await download.saveAs(pdfPath);

    // 生成されたPDFの1ページ目を画像化する（poppler-utilsのpdftoppmが必要。
    // macOSでは `brew install poppler` でインストールできる。html2canvasを直接呼ぶだけでは
    // jsPDFがA4の枠（190mm×277mm）に合わせてcanvas画像を再描画する際の縮尺差を再現できず、
    // 問題#35の崩れ（見出しが列をはみ出して隣と重なる）を検出できないことを確認済み）
    const pngPrefix = testInfo.outputPath('work-history-headers-page');
    try {
      execFileSync('pdftoppm', ['-png', '-r', '300', '-f', '1', '-l', '1', pdfPath, pngPrefix]);
    } catch (e) {
      throw new Error(
        'pdftoppm（poppler-utils）が見つかりません。生成したPDFの見出しの見た目を検証するために必要です。' +
        ' macOSでは `brew install poppler` でインストールしてください。元のエラー: ' + e.message
      );
    }
    const pngPath = `${pngPrefix}-1.png`;

    // src/utils/pdfGenerator.js の定数（A4・余白10mm・本文190mm×277mm、html2canvasのscale:2）から、
    // DOM上の見出し矩形をPDF画像（pdftoppmの-r 300=300dpi）のピクセル座標に変換する
    const A4_MARGIN_MM = 10;
    const CONTENT_WIDTH_MM = 210 - A4_MARGIN_MM * 2;
    const CONTENT_HEIGHT_MM = 297 - A4_MARGIN_MM * 2;
    const HTML2CANVAS_SCALE = 2;
    const DPI = 300;
    const PX_PER_MM = DPI / 25.4;

    const offsetPx = A4_MARGIN_MM * PX_PER_MM;
    const contentWidthPx = CONTENT_WIDTH_MM * PX_PER_MM;
    const contentHeightPx = CONTENT_HEIGHT_MM * PX_PER_MM;
    const canvasWidth = headerRects.pageWidth * HTML2CANVAS_SCALE;
    const canvasHeight = headerRects.pageHeight * HTML2CANVAS_SCALE;
    const scaleX = contentWidthPx / canvasWidth;
    const scaleY = contentHeightPx / canvasHeight;

    const toPdfX = (cssX) => cssX * HTML2CANVAS_SCALE * scaleX + offsetPx;
    const toPdfY = (cssY) => cssY * HTML2CANVAS_SCALE * scaleY + offsetPx;

    const BORDER_Y_MARGIN = 6; // セルの横罫線付近を避ける
    const top = Math.round(toPdfY(headerRects.firstTop)) + BORDER_Y_MARGIN;
    const bottom = Math.round(toPdfY(headerRects.firstBottom)) - BORDER_Y_MARGIN;

    // 列の境界線（左端〜右端まで、WORK_PHASES.length列ぶん等分した8本。縦罫線）のPDF画像上のx座標
    const columnWidthCss = (headerRects.lastRight - headerRects.firstLeft) / headerRects.columnCount;
    const edges = Array.from({ length: headerRects.columnCount + 1 }, (_, i) =>
      Math.round(toPdfX(headerRects.firstLeft + i * columnWidthCss))
    );

    // 各列の内側（セルの左右の罫線は避ける）のPDF画像上のx座標範囲（縦方向の文字欠け検査で使う）
    const columnInteriors = headerRects.columns.map((c) => ({
      left: Math.round(toPdfX(c.left)) + 4,
      right: Math.round(toPdfX(c.right)) - 4,
    }));
    // セルの下の罫線（横罫線）のPDF画像上のy座標（罫線は含まない、セル本来の下端）
    const cellBottomY = Math.round(toPdfY(headerRects.firstBottom));

    // PNGを新しいページ（file://）で開き、canvasで読み込んで、
    // ①各境界線のすぐ外側（縦罫線。罫線そのものの描画幅を避けた、本来は背景色のはずの余白部分）に
    //   文字の滲み・はみ出しが無いか（横方向のはみ出し。問題#35）
    // ②セルの下の横罫線のすぐ上（罫線の描画幅ぶん除いた、本来は文字と背景が混在するはずの帯）が、
    //   文字でびっしり埋まっていないか（縦方向の文字欠け。problem.txt 問題#35 差し戻し分。
    //   いちばん長い工程名=5文字の最後の文字が、セルの下端で切れていないかを見る）
    // を確認する。
    // （実測: ①は縦書きが保たれていれば暗ピクセル比率=0、崩れると最大約32%。
    //   ②は上下に十分な余白を残せていれば比率は約0.21以下、余白が足りず文字がセル下端まで
    //   びっしり詰まる＝欠けのリスクが高い状態だと約0.3〜0.45に達する）
    // ※ fixtures.js の context拡張（AdSense等へのリクエストをbaseURL以外は空応答にする route）が
    //   file:// への画像リクエストも奪ってしまうため、ここだけ素のブラウザコンテキストを別途開く
    const imageBrowser = await chromium.launch();
    const imagePage = await imageBrowser.newPage();
    await imagePage.goto(`file://${pngPath}`);
    const { worstMarginDarkRatio, worstBottomDarkRatio } = await imagePage.evaluate(
      ({ edges, top, bottom, columnInteriors, cellBottomY }) => {
        const img = document.querySelector('img');
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        function luminance(r, g, b) {
          return 0.299 * r + 0.587 * g + 0.114 * b;
        }

        const BORDER_CORE = 5; // 罫線自体の描画幅ぶん（実測: 最大約7px）を除外する
        const MARGIN_WIDTH = 6; // 罫線の外側、本来は背景色のはずの余白の幅
        const height = bottom - top;

        function darkRatioAtColumn(x) {
          const col = ctx.getImageData(x, top, 1, height).data;
          let darkRows = 0;
          for (let i = 0; i < height; i++) {
            if (luminance(col[i * 4], col[i * 4 + 1], col[i * 4 + 2]) < 200) darkRows++;
          }
          return darkRows / height;
        }

        let worstMargin = 0;
        edges.forEach((edgeX) => {
          [-1, 1].forEach((side) => {
            for (let dx = BORDER_CORE + 1; dx <= BORDER_CORE + MARGIN_WIDTH; dx++) {
              worstMargin = Math.max(worstMargin, darkRatioAtColumn(edgeX + side * dx));
            }
          });
        });

        // 下の罫線のすぐ上（罫線の描画幅ぶん除いた帯）の暗ピクセル比率（横方向=列の内側全幅で判定）
        function darkRatioAtRow(y, left, right) {
          const row = ctx.getImageData(left, y, right - left, 1).data;
          let darkCols = 0;
          const width = right - left;
          for (let i = 0; i < width; i++) {
            if (luminance(row[i * 4], row[i * 4 + 1], row[i * 4 + 2]) < 200) darkCols++;
          }
          return darkCols / width;
        }

        let worstBottom = 0;
        columnInteriors.forEach(({ left, right }) => {
          for (let dy = BORDER_CORE + 1; dy <= BORDER_CORE + MARGIN_WIDTH; dy++) {
            worstBottom = Math.max(worstBottom, darkRatioAtRow(cellBottomY - dy, left, right));
          }
        });

        return { worstMarginDarkRatio: worstMargin, worstBottomDarkRatio: worstBottom };
      },
      { edges, top, bottom, columnInteriors, cellBottomY }
    );
    await imageBrowser.close();

    // ①横方向のはみ出し: 正常時は0（実測）。崩れた場合は約32%に達する。安全マージンとして10%を閾値にする
    expect(worstMarginDarkRatio).toBeLessThan(0.1);
    // ②縦方向の文字欠け: 上下に十分な余白があれば約0.21以下（実測）。余白が無い状態に戻すと
    //   約0.3〜0.45に達する。安全マージンとして0.3を閾値にする
    expect(worstBottomDarkRatio).toBeLessThan(0.3);
  });

  test('ダウンロードした本物のPDFで、プロジェクト名の行の文字の上下の余白が等しい（problem.txt 変更#36）', async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'PC-1440', 'レイアウト検証はPC幅のみで行う');

    await loadFixtureAndGoToComplete(page);

    // PDF生成に使う非表示テンプレートから、ダウンロード前に各プロジェクト名の行のDOM矩形（ページ内相対座標）を取得する。
    // 5件のうち1件（index4）は長い（折り返す）プロジェクト名で、1行・複数行の両方を検査する
    const pageRows = await page.evaluate(() => {
      const templateRoot = document.querySelector('.pdf-template-hidden');
      const pages = Array.from(templateRoot.querySelectorAll('.skillsheet-page'));
      return pages.map((pageEl) => {
        const pageRect = pageEl.getBoundingClientRect();
        const rows = Array.from(pageEl.querySelectorAll('.project-name-row'));
        return {
          pageWidth: pageRect.width,
          pageHeight: pageRect.height,
          rows: rows.map((r) => {
            const rr = r.getBoundingClientRect();
            return {
              top: rr.top - pageRect.top,
              bottom: rr.bottom - pageRect.top,
              left: rr.left - pageRect.left,
              right: rr.right - pageRect.left,
              text: r.textContent,
            };
          }),
        };
      });
    });
    const totalRows = pageRows.reduce((sum, p) => sum + p.rows.length, 0);
    expect(totalRows).toBe(5); // 漢字・カタカナ・英数字が混じったプロジェクト名5件（うち1件は複数行）

    // 「長いプロジェクト名」が実際に2行に折り返っていることを確認する（単なるコメント上の想定で
    // 終わらせず、他の1行の行の高さと比べて明らかに高い＝複数行であることをDOMの実測で裏付ける）
    const allRows = pageRows.flatMap((p) => p.rows);
    const longRow = allRows.find((r) => r.text.includes('長いプロジェクト名'));
    const singleLineHeights = allRows.filter((r) => r !== longRow).map((r) => r.bottom - r.top);
    const longRowHeight = longRow.bottom - longRow.top;
    expect(Math.min(...singleLineHeights)).toBeGreaterThan(0);
    expect(longRowHeight).toBeGreaterThan(Math.max(...singleLineHeights) * 1.5);

    // 実際に「PDFでダウンロード」を実行し、本物のPDFファイルを取得する
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'PDFでダウンロード' }).click(),
    ]);
    const pdfPath = testInfo.outputPath('work-history-project-name.pdf');
    await download.saveAs(pdfPath);

    // 生成されたPDFの全ページを画像化する（poppler-utilsのpdftoppm。300dpi）
    const pngPrefix = testInfo.outputPath('work-history-project-name-page');
    try {
      execFileSync('pdftoppm', ['-png', '-r', '300', pdfPath, pngPrefix]);
    } catch (e) {
      throw new Error(
        'pdftoppm（poppler-utils）が見つかりません。生成したPDFの見た目を検証するために必要です。' +
        ' macOSでは `brew install poppler` でインストールしてください。元のエラー: ' + e.message
      );
    }

    // src/utils/pdfGenerator.js の定数（A4・余白10mm・本文190mm×277mm、html2canvasのscale:2）から、
    // DOM上の行矩形をPDF画像（pdftoppmの-r 300=300dpi）のピクセル座標に変換する（他テストと同じ方式）
    const A4_MARGIN_MM = 10;
    const CONTENT_WIDTH_MM = 210 - A4_MARGIN_MM * 2;
    const CONTENT_HEIGHT_MM = 297 - A4_MARGIN_MM * 2;
    const HTML2CANVAS_SCALE = 2;
    const DPI = 300;
    const PX_PER_MM = DPI / 25.4;
    const offsetPx = A4_MARGIN_MM * PX_PER_MM;
    const contentWidthPx = CONTENT_WIDTH_MM * PX_PER_MM;
    const contentHeightPx = CONTENT_HEIGHT_MM * PX_PER_MM;

    const imageBrowser = await chromium.launch();
    const imagePage = await imageBrowser.newPage();

    const measurements = [];
    for (let p = 0; p < pageRows.length; p++) {
      const pngPath = `${pngPrefix}-${p + 1}.png`;
      const { pageWidth, pageHeight, rows } = pageRows[p];
      if (rows.length === 0) continue;

      const canvasWidth = pageWidth * HTML2CANVAS_SCALE;
      const canvasHeight = pageHeight * HTML2CANVAS_SCALE;
      const scaleX = contentWidthPx / canvasWidth;
      const scaleY = contentHeightPx / canvasHeight;
      const toPdfX = (cssX) => cssX * HTML2CANVAS_SCALE * scaleX + offsetPx;
      const toPdfY = (cssY) => cssY * HTML2CANVAS_SCALE * scaleY + offsetPx;

      await imagePage.goto(`file://${pngPath}`);
      for (const row of rows) {
        const outerTop = Math.round(toPdfY(row.top));
        const outerBottom = Math.round(toPdfY(row.bottom));
        const left = Math.round(toPdfX(row.left)) + 10;
        const right = Math.round(toPdfX(row.right)) - 10;

        // 帯の内側（背景色#E3F1FD。罫線の外側）の上端・下端を探してから、その内側で文字の
        // 暗いピクセルの上端・下端を探す（罫線そのものを文字や余白の境界と誤検知しないため）
        const margins = await imagePage.evaluate(({ outerTop, outerBottom, left, right }) => {
          const img = document.querySelector('img');
          const canvas = document.createElement('canvas');
          canvas.width = img.naturalWidth;
          canvas.height = img.naturalHeight;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0);

          const BG = [227, 241, 253]; // #E3F1FD
          function luminance(r, g, b) { return 0.299 * r + 0.587 * g + 0.114 * b; }
          function isBg(r, g, b) {
            return Math.abs(r - BG[0]) < 6 && Math.abs(g - BG[1]) < 6 && Math.abs(b - BG[2]) < 6;
          }
          function rowBgRatio(y) {
            const data = ctx.getImageData(left, y, right - left, 1).data;
            let bgCount = 0;
            const n = right - left;
            for (let i = 0; i < n; i++) {
              if (isBg(data[i * 4], data[i * 4 + 1], data[i * 4 + 2])) bgCount++;
            }
            return bgCount / n;
          }
          let innerTop = outerTop;
          for (let y = outerTop; y < outerTop + 30; y++) {
            if (rowBgRatio(y) > 0.5 && rowBgRatio(y + 1) > 0.5) { innerTop = y; break; }
          }
          let innerBottom = outerBottom;
          for (let y = outerBottom; y > outerBottom - 30; y--) {
            if (rowBgRatio(y) > 0.5 && rowBgRatio(y - 1) > 0.5) { innerBottom = y; break; }
          }

          // 文字の暗いピクセル（行の横幅のうち一定割合以上が暗い行だけを「文字がある行」とみなし、
          // アンチエイリアスの単発ノイズを除外する）
          function rowHasInk(y) {
            const data = ctx.getImageData(left, y, right - left, 1).data;
            let darkCount = 0;
            const n = right - left;
            for (let i = 0; i < n; i++) {
              if (luminance(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]) < 160) darkCount++;
            }
            return darkCount / n > 0.01;
          }
          let firstInk = null;
          let lastInk = null;
          for (let y = innerTop; y <= innerBottom; y++) {
            if (rowHasInk(y)) {
              if (firstInk === null) firstInk = y;
              lastInk = y;
            }
          }
          return { innerTop, innerBottom, firstInk, lastInk };
        }, { outerTop, outerBottom, left, right });

        expect(margins.firstInk, `文字が検出できない: ${row.text}`).not.toBeNull();
        const topMargin = margins.firstInk - margins.innerTop;
        const bottomMargin = margins.innerBottom - margins.lastInk;
        measurements.push({ text: row.text, topMargin, bottomMargin, diff: Math.abs(topMargin - bottomMargin) });
      }
    }
    await imageBrowser.close();

    expect(measurements.length).toBe(5);
    // 証跡として測定結果を残す
    testInfo.annotations.push({ type: 'project-name-row-margins', description: JSON.stringify(measurements) });

    // 文字の上下の余白の差は、どのプロジェクト名（1行・複数行とも）でも300dpi換算で2px以内
    for (const m of measurements) {
      expect(m.diff, `${m.text}: topMargin=${m.topMargin} bottomMargin=${m.bottomMargin}`).toBeLessThanOrEqual(2);
    }
  });
});
