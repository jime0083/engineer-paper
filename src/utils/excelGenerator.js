/**
 * Excel生成ユーティリティ
 * exceljsライブラリを使用してスキルシートをExcelファイルとして生成
 */
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { WORK_PHASES } from '../config/workPhases';

/**
 * 職務経歴テーブルの担当工程列の開始位置（1始まり。F列）と、
 * 担当工程7列を含めたテーブルの最終列（requirements.md §4b-2）
 */
const WORK_PHASE_START_COLUMN = 6;
const WORK_TABLE_LAST_COLUMN = WORK_PHASE_START_COLUMN + WORK_PHASES.length - 1;

/**
 * プロジェクト名の行の文字色・背景色
 * 参考物（ユーザー共有のExcel）から計測した色。書類だけで使用（2026-12-24 ユーザー承認）
 */
const PROJECT_NAME_FONT_COLOR = 'FF263FA8';
const PROJECT_NAME_FILL_COLOR = 'FFE3F1FD';

/** 業務内容セルの折り返しの目安文字数（C列の幅に合わせた概算） */
const WORK_CONTENT_CHARS_PER_LINE = 22;
/** 行の高さの計算に使う1行あたりの高さ(pt) */
const WORK_ROW_LINE_HEIGHT = 14;
/** 職務経歴データ行の最小高さ(pt) */
const WORK_ROW_MIN_HEIGHT = 60;

/**
 * 年齢を計算
 */
function calculateAge(birthDate) {
  if (!birthDate?.year || !birthDate?.month || !birthDate?.day) return '';
  const today = new Date();
  const birth = new Date(birthDate.year, birthDate.month - 1, birthDate.day);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return `${age}歳`;
}

/**
 * 生年月日をフォーマット
 */
function formatBirthDate(birthDate) {
  if (!birthDate?.year || !birthDate?.month || !birthDate?.day) return '';
  return `${birthDate.year}年${birthDate.month}月${birthDate.day}日`;
}

/**
 * 作成日をフォーマット
 */
function formatCreationDate(creationDate) {
  const date = creationDate?.creationDate;
  if (!date?.year || !date?.month || !date?.day) {
    const now = new Date();
    return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
  }
  return `${date.year}年${date.month}月${date.day}日`;
}

/**
 * 性別を表示用に変換
 */
function formatGender(gender) {
  const genderMap = {
    male: '男性',
    female: '女性',
    other: 'その他',
    'no-answer': '-',
  };
  return genderMap[gender] || '-';
}

/**
 * 住所をフォーマット
 */
function formatAddress(address) {
  const parts = [];
  if (address.prefecture) parts.push(address.prefecture);
  if (address.city) parts.push(address.city);
  if (address.address) parts.push(address.address);
  return parts.join(' ') || '-';
}

/**
 * 稼働期間を計算
 */
function calculateWorkDuration(history) {
  const { startPeriod, endPeriod, isCurrentJob } = history;
  if (!startPeriod?.year || !startPeriod?.month) return '';

  const startDate = new Date(startPeriod.year, startPeriod.month - 1);
  let endDate;

  if (isCurrentJob) {
    endDate = new Date();
  } else if (endPeriod?.year && endPeriod?.month) {
    endDate = new Date(endPeriod.year, endPeriod.month - 1);
  } else {
    return '';
  }

  const months =
    (endDate.getFullYear() - startDate.getFullYear()) * 12 +
    (endDate.getMonth() - startDate.getMonth()) +
    1;
  const years = Math.floor(months / 12);
  const remainingMonths = months % 12;

  if (years > 0 && remainingMonths > 0) {
    return `${years}年${remainingMonths}ヶ月`;
  } else if (years > 0) {
    return `${years}年`;
  } else {
    return `${remainingMonths}ヶ月`;
  }
}

/**
 * 期間をフォーマット
 */
function formatPeriod(history) {
  const { startPeriod, endPeriod, isCurrentJob } = history;
  if (!startPeriod?.year || !startPeriod?.month) return '';

  const start = `${startPeriod.year}/${String(startPeriod.month).padStart(2, '0')}`;
  let end = '';

  if (isCurrentJob) {
    end = '現在';
  } else if (endPeriod?.year && endPeriod?.month) {
    end = `${endPeriod.year}/${String(endPeriod.month).padStart(2, '0')}`;
  }

  return `${start}～${end}`;
}

/**
 * 経歴の期間をフォーマット
 */
function formatCareerPeriod(career) {
  if (!career?.startPeriod?.year || !career?.startPeriod?.month) return '';
  const start = `${career.startPeriod.year}年${career.startPeriod.month}月`;

  // 「現在」の場合は終了年月を表示しない
  if (career.isCurrentJob) {
    return `${start}〜`;
  }

  let end = '';
  if (career.endPeriod?.year && career.endPeriod?.month) {
    end = `${career.endPeriod.year}年${career.endPeriod.month}月`;
  }
  return `${start}〜${end}`;
}

/**
 * ヘッダーセルのスタイルを設定
 */
function setHeaderStyle(cell) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE8E8E8' },
  };
  cell.font = { bold: true, size: 10 };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  };
}

/**
 * ラベルセルのスタイルを設定
 */
function setLabelStyle(cell) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFF5F5F5' },
  };
  cell.font = { bold: true, size: 10 };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  };
}

/**
 * 通常セルのスタイルを設定
 */
function setCellStyle(cell) {
  cell.font = { size: 10 };
  cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  };
}

/**
 * プロジェクト名の行のスタイルを設定（requirements.md §4b-2）
 * 表の横幅いっぱいに結合される行。文字は大きめ・太字・#263FA8、背景は #E3F1FD
 */
function setProjectNameStyle(cell) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: PROJECT_NAME_FILL_COLOR },
  };
  cell.font = { bold: true, size: 13, color: { argb: PROJECT_NAME_FONT_COLOR } };
  cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  };
}

/**
 * 担当工程の列見出し（縦書き）のスタイルを設定
 */
function setPhaseHeaderStyle(cell) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE8E8E8' },
  };
  cell.font = { bold: true, size: 9 };
  cell.alignment = {
    vertical: 'middle',
    horizontal: 'center',
    wrapText: true,
    textRotation: 'vertical',
  };
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  };
}

/**
 * 担当工程の選択セル（●）のスタイルを設定
 */
function setPhaseCellStyle(cell) {
  cell.font = { size: 10 };
  cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  cell.border = {
    top: { style: 'thin' },
    left: { style: 'thin' },
    bottom: { style: 'thin' },
    right: { style: 'thin' },
  };
}

/**
 * 業務内容セルのテキストを組み立てる（requirements.md §4b-2）
 * 【概要】【担当範囲】【業務内容】の見出しで区切る。空欄の項目は見出しごと省略する
 */
function buildWorkContentText(history) {
  const sections = [
    { label: '概要', value: history.summary },
    { label: '担当範囲', value: history.scope },
    { label: '業務内容', value: history.duties },
  ].filter((section) => section.value);

  if (sections.length === 0) return '-';

  return sections.map((section) => `【${section.label}】\n${section.value}`).join('\n\n');
}

/**
 * 折り返しを考慮した行数を見積もる
 */
function estimateWrappedLineCount(text, charsPerLine) {
  return text.split('\n').reduce((total, line) => {
    return total + Math.max(1, Math.ceil(line.length / charsPerLine));
  }, 0);
}

/**
 * 業務内容セルに必要な行数を見積もる（見出し行・セクション間の空行を含む）
 */
function estimateWorkContentLineCount(history) {
  const values = [history.summary, history.scope, history.duties].filter(Boolean);
  if (values.length === 0) return 1;

  const contentLines = values.reduce(
    (total, value) => total + 1 + estimateWrappedLineCount(value, WORK_CONTENT_CHARS_PER_LINE),
    0
  );
  // セクション間の空行（joinの"\n\n"の分）
  return contentLines + (values.length - 1);
}

/**
 * 職務経歴データ行の高さを、業務内容の分量に合わせて計算する
 */
function calculateWorkRowHeight(history) {
  const contentLines = estimateWorkContentLineCount(history);
  const roleLines = 2; // 役割 + 規模
  const techLines = [history.languages, history.tools].filter(Boolean).length || 1;
  const lines = Math.max(contentLines, roleLines, techLines);
  return Math.max(WORK_ROW_MIN_HEIGHT, lines * WORK_ROW_LINE_HEIGHT + 10);
}

/**
 * Excelワークブックを生成
 */
export async function generateExcelWorkbook(formData) {
  const { profile, address, contact, skills, workHistories, careers, selfPR, creationDate } = formData;

  const workbook = new ExcelJS.Workbook();

  // ========== シート1: プロフィール ==========
  const profileSheet = workbook.addWorksheet('プロフィール');

  // 列幅を設定（プロフィール用）
  profileSheet.columns = [
    { width: 12 },  // A
    { width: 18 },  // B
    { width: 12 },  // C
    { width: 18 },  // D
    { width: 15 },  // E
    { width: 20 },  // F
  ];

  let rowNum = 1;

  // タイトル
  profileSheet.mergeCells(`A${rowNum}:F${rowNum}`);
  let cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = 'スキルシート';
  cell.font = { bold: true, size: 18 };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  profileSheet.getRow(rowNum).height = 30;
  rowNum++;

  // 作成日
  profileSheet.mergeCells(`A${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = `作成日: ${formatCreationDate(creationDate)}`;
  cell.alignment = { horizontal: 'right', vertical: 'middle' };
  cell.font = { size: 10 };
  rowNum += 2;

  // 基本情報
  // 行1: 氏名・ふりがな
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = '氏名';
  setLabelStyle(cell);
  cell = profileSheet.getCell(`B${rowNum}`);
  cell.value = `${profile.lastName || ''} ${profile.firstName || ''}`;
  setCellStyle(cell);
  cell = profileSheet.getCell(`C${rowNum}`);
  cell.value = 'ふりがな';
  setLabelStyle(cell);
  profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`D${rowNum}`);
  cell.value = `${profile.lastNameKana || ''} ${profile.firstNameKana || ''}`;
  setCellStyle(cell);
  rowNum++;

  // 行2: 性別・生年月日
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = '性別';
  setLabelStyle(cell);
  cell = profileSheet.getCell(`B${rowNum}`);
  cell.value = formatGender(profile.gender);
  setCellStyle(cell);
  cell = profileSheet.getCell(`C${rowNum}`);
  cell.value = '生年月日';
  setLabelStyle(cell);
  profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`D${rowNum}`);
  cell.value = formatBirthDate(profile.birthDate);
  setCellStyle(cell);
  rowNum++;

  // 行3: 年齢・最寄駅
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = '年齢';
  setLabelStyle(cell);
  cell = profileSheet.getCell(`B${rowNum}`);
  cell.value = calculateAge(profile.birthDate);
  setCellStyle(cell);
  cell = profileSheet.getCell(`C${rowNum}`);
  cell.value = '最寄駅';
  setLabelStyle(cell);
  profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`D${rowNum}`);
  cell.value = address.nearestStation || '-';
  setCellStyle(cell);
  rowNum++;

  // 行4: 住所
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = '住所';
  setLabelStyle(cell);
  profileSheet.mergeCells(`B${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`B${rowNum}`);
  cell.value = formatAddress(address);
  setCellStyle(cell);
  rowNum++;

  // 行5: 電話番号・メール
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = '電話番号';
  setLabelStyle(cell);
  cell = profileSheet.getCell(`B${rowNum}`);
  cell.value = contact?.phone || '-';
  setCellStyle(cell);
  cell = profileSheet.getCell(`C${rowNum}`);
  cell.value = 'メール';
  setLabelStyle(cell);
  profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`D${rowNum}`);
  cell.value = contact?.email || '-';
  setCellStyle(cell);
  rowNum++;

  // 行6: 資格
  cell = profileSheet.getCell(`A${rowNum}`);
  cell.value = '資格';
  setLabelStyle(cell);
  profileSheet.mergeCells(`B${rowNum}:F${rowNum}`);
  cell = profileSheet.getCell(`B${rowNum}`);
  cell.value = profile.qualifications || '-';
  setCellStyle(cell);
  rowNum += 2;

  // 経歴（配列対応）
  const confirmedCareers = careers
    .filter((c) => c.company && c.isConfirmed)
    .sort((a, b) => {
      const dateA = new Date(a.startPeriod?.year || 0, (a.startPeriod?.month || 1) - 1);
      const dateB = new Date(b.startPeriod?.year || 0, (b.startPeriod?.month || 1) - 1);
      return dateA - dateB; // 昇順（古い順）
    });

  if (confirmedCareers.length > 0) {
    profileSheet.mergeCells(`A${rowNum}:F${rowNum}`);
    cell = profileSheet.getCell(`A${rowNum}`);
    cell.value = '経歴';
    cell.font = { bold: true, size: 12 };
    rowNum++;

    // ヘッダー
    profileSheet.mergeCells(`A${rowNum}:C${rowNum}`);
    cell = profileSheet.getCell(`A${rowNum}`);
    cell.value = '期間';
    setHeaderStyle(cell);
    profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
    cell = profileSheet.getCell(`D${rowNum}`);
    cell.value = '職歴';
    setHeaderStyle(cell);
    rowNum++;

    // 経歴データ
    confirmedCareers.forEach((career) => {
      profileSheet.mergeCells(`A${rowNum}:C${rowNum}`);
      cell = profileSheet.getCell(`A${rowNum}`);
      cell.value = formatCareerPeriod(career);
      setCellStyle(cell);
      profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
      cell = profileSheet.getCell(`D${rowNum}`);
      cell.value = career.company || '-';
      setCellStyle(cell);
      rowNum++;
    });

    rowNum++;
  }

  // スキル
  const confirmedSkills = skills.filter((s) => s.name && s.isConfirmed);
  if (confirmedSkills.length > 0) {
    profileSheet.mergeCells(`A${rowNum}:F${rowNum}`);
    cell = profileSheet.getCell(`A${rowNum}`);
    cell.value = 'スキル';
    cell.font = { bold: true, size: 12 };
    rowNum++;

    // ヘッダー
    cell = profileSheet.getCell(`A${rowNum}`);
    cell.value = 'スキル';
    setHeaderStyle(cell);
    profileSheet.mergeCells(`B${rowNum}:C${rowNum}`);
    cell = profileSheet.getCell(`B${rowNum}`);
    cell.value = '経験年数';
    setHeaderStyle(cell);
    profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
    cell = profileSheet.getCell(`D${rowNum}`);
    cell.value = '習熟度・説明';
    setHeaderStyle(cell);
    rowNum++;

    // データ
    confirmedSkills.forEach((skill) => {
      cell = profileSheet.getCell(`A${rowNum}`);
      cell.value = skill.name;
      setCellStyle(cell);
      profileSheet.mergeCells(`B${rowNum}:C${rowNum}`);
      cell = profileSheet.getCell(`B${rowNum}`);
      cell.value = skill.experience;
      setCellStyle(cell);
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      profileSheet.mergeCells(`D${rowNum}:F${rowNum}`);
      cell = profileSheet.getCell(`D${rowNum}`);
      cell.value = skill.description || '-';
      setCellStyle(cell);
      rowNum++;
    });

    rowNum++;
  }

  // 自己PR
  if (selfPR?.selfPR) {
    profileSheet.mergeCells(`A${rowNum}:F${rowNum}`);
    cell = profileSheet.getCell(`A${rowNum}`);
    cell.value = '自己PR';
    cell.font = { bold: true, size: 12 };
    rowNum++;

    profileSheet.mergeCells(`A${rowNum}:F${rowNum}`);
    cell = profileSheet.getCell(`A${rowNum}`);
    cell.value = selfPR.selfPR;
    setCellStyle(cell);
    cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
    profileSheet.getRow(rowNum).height = 120;
  }

  // ========== シート2: 職務経歴 ==========
  const workSheet = workbook.addWorksheet('職務経歴');

  // 列幅を設定（職務経歴用。担当工程7列ぶん、他の列を少し狭くする）
  workSheet.columns = [
    { width: 12 },  // A: 期間
    { width: 8 },   // B: 稼働
    { width: 46 },  // C: 業務内容
    { width: 13 },  // D: 役割/規模
    { width: 24 },  // E: 言語等
    ...WORK_PHASES.map(() => ({ width: 4 })), // F〜L: 担当工程
  ];

  const confirmedHistories = workHistories
    .filter((h) => h.projectName && h.isConfirmed)
    .sort((a, b) => {
      const dateA = new Date(a.startPeriod?.year || 0, (a.startPeriod?.month || 1) - 1);
      const dateB = new Date(b.startPeriod?.year || 0, (b.startPeriod?.month || 1) - 1);
      return dateB - dateA;
    });

  let workRow = 1;

  // タイトル
  workSheet.mergeCells(workRow, 1, workRow, WORK_TABLE_LAST_COLUMN);
  cell = workSheet.getCell(workRow, 1);
  cell.value = '職務経歴';
  cell.font = { bold: true, size: 18 };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  workSheet.getRow(workRow).height = 30;
  workRow += 2;

  if (confirmedHistories.length > 0) {
    // ヘッダー
    cell = workSheet.getCell(workRow, 1);
    cell.value = '期間';
    setHeaderStyle(cell);
    cell = workSheet.getCell(workRow, 2);
    cell.value = '稼働';
    setHeaderStyle(cell);
    cell = workSheet.getCell(workRow, 3);
    cell.value = '業務内容';
    setHeaderStyle(cell);
    cell = workSheet.getCell(workRow, 4);
    cell.value = '役割/規模';
    setHeaderStyle(cell);
    cell = workSheet.getCell(workRow, 5);
    cell.value = '言語/FW/MW/ツール等';
    setHeaderStyle(cell);
    WORK_PHASES.forEach((phase, index) => {
      cell = workSheet.getCell(workRow, WORK_PHASE_START_COLUMN + index);
      cell.value = phase;
      setPhaseHeaderStyle(cell);
    });
    workSheet.getRow(workRow).height = 70; // 担当工程の縦書き見出しが収まる高さ
    workRow++;

    // データ
    confirmedHistories.forEach((history) => {
      // プロジェクト名の行（表の横幅いっぱいに結合。requirements.md §4b-2）
      workSheet.mergeCells(workRow, 1, workRow, WORK_TABLE_LAST_COLUMN);
      cell = workSheet.getCell(workRow, 1);
      cell.value = history.projectName || '';
      setProjectNameStyle(cell);
      workSheet.getRow(workRow).height = 22;
      workRow++;

      const techStack = [history.languages, history.tools].filter(Boolean).join('\n');

      cell = workSheet.getCell(workRow, 1);
      cell.value = formatPeriod(history);
      setCellStyle(cell);
      cell = workSheet.getCell(workRow, 2);
      cell.value = calculateWorkDuration(history);
      setCellStyle(cell);
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      cell = workSheet.getCell(workRow, 3);
      cell.value = buildWorkContentText(history);
      setCellStyle(cell);
      cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
      cell = workSheet.getCell(workRow, 4);
      cell.value = `${history.role || '-'}\n${history.scale || ''}`;
      setCellStyle(cell);
      cell = workSheet.getCell(workRow, 5);
      cell.value = techStack || '-';
      setCellStyle(cell);

      WORK_PHASES.forEach((phase, index) => {
        cell = workSheet.getCell(workRow, WORK_PHASE_START_COLUMN + index);
        cell.value = history.phases?.includes(phase) ? '●' : '';
        setPhaseCellStyle(cell);
      });

      workSheet.getRow(workRow).height = calculateWorkRowHeight(history);
      workRow++;
    });
  } else {
    // 職務経歴がない場合
    workSheet.mergeCells(workRow, 1, workRow, WORK_TABLE_LAST_COLUMN);
    cell = workSheet.getCell(workRow, 1);
    cell.value = '職務経歴はありません';
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  }

  return workbook;
}

/**
 * Excelファイルをダウンロード
 */
export async function downloadExcel(formData, fileName) {
  try {
    const workbook = await generateExcelWorkbook(formData);
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    saveAs(blob, fileName);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Excelファイル名を生成
 */
export function generateExcelFileName(formData) {
  const { profile, creationDate } = formData;
  const name = profile.lastName || 'skillsheet';
  const date = creationDate?.creationDate;

  let dateStr = '';
  if (date?.year && date?.month && date?.day) {
    dateStr = `_${date.year}${String(date.month).padStart(2, '0')}${String(date.day).padStart(2, '0')}`;
  } else {
    const now = new Date();
    dateStr = `_${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  }

  return `${name}${dateStr}.xlsx`;
}
