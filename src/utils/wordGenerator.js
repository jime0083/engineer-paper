/**
 * Word生成ユーティリティ
 * docxライブラリを使用してスキルシートをWordファイルとして生成
 */
import {
  Document,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  ShadingType,
  TableLayoutType,
  TextDirection,
  VerticalAlign,
  Packer,
} from 'docx';
import { saveAs } from 'file-saver';
import { WORK_PHASES } from '../config/workPhases';

/**
 * 職務経歴：プロジェクト名の行の色（requirements.md §4b-2）。
 * ユーザー共有のExcelスクリーンショットから計測した色。書類だけで使い、サイトの画面には使わない。
 */
const PROJECT_NAME_TEXT_COLOR = '263FA8';
const PROJECT_NAME_BG_COLOR = 'E3F1FD';

/** 業務内容セルの見出し（空欄の項目は見出しごと表示しない） */
const DUTY_SECTIONS = [
  { key: 'summary', label: '概要' },
  { key: 'scope', label: '担当範囲' },
  { key: 'duties', label: '業務内容' },
];

/** 職務経歴テーブルの列幅（割合）。担当工程7列ぶん、他の列を少し狭くしている */
const WORK_HISTORY_MAIN_COLUMN_PERCENTS = [12, 8, 27, 12, 20];
const WORK_HISTORY_PHASE_COLUMN_PERCENT = 3;
const WORK_HISTORY_COLUMN_PERCENTS = [
  ...WORK_HISTORY_MAIN_COLUMN_PERCENTS,
  ...WORK_PHASES.map(() => WORK_HISTORY_PHASE_COLUMN_PERCENT),
];
const WORK_HISTORY_TOTAL_COLUMNS = WORK_HISTORY_COLUMN_PERCENTS.length;

/**
 * ページ本文の横幅（twips）。A4(11906) - 左右マージン(各1440) = 9026。
 * テーブルの列幅グリッド（columnWidths）算出に使用する。
 */
const CONTENT_WIDTH = 9026;

/** 割合(合計100)から列幅(twips)の配列を作る */
function colWidths(percents) {
  return percents.map((pct) => Math.round((CONTENT_WIDTH * pct) / 100));
}

/**
 * 改行を含むテキストをTextRunの配列に変換
 * @param {string} text - 変換するテキスト
 * @param {object} options - TextRunのオプション
 * @returns {TextRun[]} TextRunの配列
 */
function createTextRunsWithBreaks(text, options = {}) {
  if (!text) return [new TextRun({ text: '-', ...options })];

  const lines = text.split('\n');
  const textRuns = [];

  lines.forEach((line, index) => {
    if (index > 0) {
      textRuns.push(new TextRun({ break: 1, ...options }));
    }
    textRuns.push(new TextRun({ text: line, ...options }));
  });

  return textRuns;
}

/**
 * 改行を含むテキストをParagraphの配列に変換
 * @param {string} text - 変換するテキスト
 * @param {object} options - TextRunのオプション
 * @returns {Paragraph[]} Paragraphの配列
 */
function createParagraphsWithBreaks(text, options = {}) {
  if (!text) return [new Paragraph({ children: [new TextRun({ text: '-', ...options })] })];

  const lines = text.split('\n');
  return lines.map(
    (line) =>
      new Paragraph({
        children: [new TextRun({ text: line, ...options })],
      })
  );
}

/**
 * セクション見出しを作成（PDFと同じデザイン：グレー座布団＋左の濃い縦バー＋黒太字）
 * ※ Word標準の「Heading2」スタイル（青色）は使わない。
 */
function createSectionHeading(text) {
  return new Paragraph({
    children: [new TextRun({ text, bold: true, size: 26, color: '333333' })],
    // グレーの座布団（背景色）
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F0F0F0' },
    // 左端の濃い縦アクセントバー（PDFの border-left: 3px #333 相当）
    border: {
      left: { style: BorderStyle.SINGLE, size: 18, color: '333333', space: 6 },
    },
    spacing: { before: 400, after: 200 },
  });
}

/**
 * 共通のテーブルセルボーダースタイル
 */
const tableBorders = {
  top: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
};

/**
 * ヘッダーセルを作成
 */
function createHeaderCell(text, width) {
  return new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text, bold: true, size: 20 })],
        alignment: AlignmentType.CENTER,
      }),
    ],
    width: { size: width, type: WidthType.PERCENTAGE },
    shading: { fill: 'E8E8E8' },
    borders: tableBorders,
  });
}

/**
 * 通常セルを作成（改行対応）
 */
function createCell(text, width, options = {}) {
  const { alignment = AlignmentType.LEFT, bold = false } = options;
  return new TableCell({
    children: [
      new Paragraph({
        children: createTextRunsWithBreaks(text, { bold, size: 20 }),
        alignment,
      }),
    ],
    width: { size: width, type: WidthType.PERCENTAGE },
    borders: tableBorders,
  });
}

/**
 * 基本情報テーブルのラベルセルを作成
 */
function createLabelCell(text, width) {
  return new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text, bold: true, size: 20 })],
        alignment: AlignmentType.CENTER,
      }),
    ],
    width: { size: width, type: WidthType.PERCENTAGE },
    shading: { fill: 'F5F5F5' },
    borders: tableBorders,
  });
}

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
 * 基本情報テーブルを作成
 */
function createBasicInfoTable(formData) {
  const { profile, address, contact } = formData;

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: colWidths([15, 35, 15, 35]),
    layout: TableLayoutType.FIXED,
    rows: [
      new TableRow({
        children: [
          createLabelCell('氏名', 15),
          createCell(`${profile.lastName || ''} ${profile.firstName || ''}`, 35),
          createLabelCell('ふりがな', 15),
          createCell(`${profile.lastNameKana || ''} ${profile.firstNameKana || ''}`, 35),
        ],
      }),
      new TableRow({
        children: [
          createLabelCell('性別', 15),
          createCell(formatGender(profile.gender), 35),
          createLabelCell('生年月日', 15),
          createCell(formatBirthDate(profile.birthDate), 35),
        ],
      }),
      new TableRow({
        children: [
          createLabelCell('年齢', 15),
          createCell(calculateAge(profile.birthDate), 35),
          createLabelCell('最寄駅', 15),
          createCell(address.nearestStation, 35),
        ],
      }),
      new TableRow({
        children: [
          createLabelCell('住所', 15),
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: formatAddress(address), size: 20 })],
              }),
            ],
            width: { size: 85, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: tableBorders,
          }),
        ],
      }),
      new TableRow({
        children: [
          createLabelCell('電話番号', 15),
          createCell(contact?.phone, 35),
          createLabelCell('メール', 15),
          createCell(contact?.email, 35),
        ],
      }),
      new TableRow({
        children: [
          createLabelCell('資格', 15),
          new TableCell({
            children: [
              new Paragraph({
                children: [new TextRun({ text: profile.qualifications || '-', size: 20 })],
              }),
            ],
            width: { size: 85, type: WidthType.PERCENTAGE },
            columnSpan: 3,
            borders: tableBorders,
          }),
        ],
      }),
    ],
  });
}

/**
 * スキルテーブルを作成
 */
function createSkillsTable(skills) {
  const confirmedSkills = skills.filter((s) => s.name && s.isConfirmed);

  if (confirmedSkills.length === 0) return null;

  const headerRow = new TableRow({
    children: [
      createHeaderCell('スキル', 30),
      createHeaderCell('経験年数', 20),
      createHeaderCell('習熟度・説明', 50),
    ],
  });

  const dataRows = confirmedSkills.map(
    (skill) =>
      new TableRow({
        children: [
          createCell(skill.name, 30),
          createCell(skill.experience, 20, { alignment: AlignmentType.CENTER }),
          createCell(skill.description, 50),
        ],
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: colWidths([30, 20, 50]),
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });
}

/**
 * プロジェクト名の行（表の横幅いっぱいに結合・大きめ太字・#263FA8・背景 #E3F1FD）
 */
function createProjectNameRow(projectName) {
  return new TableRow({
    children: [
      new TableCell({
        children: [
          new Paragraph({
            children: [
              new TextRun({
                text: projectName || '-',
                bold: true,
                size: 24,
                color: PROJECT_NAME_TEXT_COLOR,
              }),
            ],
          }),
        ],
        columnSpan: WORK_HISTORY_TOTAL_COLUMNS,
        width: { size: 100, type: WidthType.PERCENTAGE },
        shading: { fill: PROJECT_NAME_BG_COLOR },
        borders: tableBorders,
      }),
    ],
  });
}

/**
 * 業務内容セルの中身を作成。
 * 「【概要】」「【担当範囲】」「【業務内容】」の見出しで区切り、空欄の項目は見出しごと表示しない。
 */
function createDutyCellParagraphs(history) {
  const sections = DUTY_SECTIONS.filter((section) => (history[section.key] || '').trim());

  if (sections.length === 0) {
    return [new Paragraph({ children: [new TextRun({ text: '-', size: 18 })] })];
  }

  const paragraphs = [];
  sections.forEach((section, index) => {
    paragraphs.push(
      new Paragraph({
        children: [new TextRun({ text: `【${section.label}】`, bold: true, size: 18 })],
        spacing: index > 0 ? { before: 120 } : undefined,
      })
    );
    paragraphs.push(...createParagraphsWithBreaks(history[section.key], { size: 18 }));
  });

  return paragraphs;
}

/**
 * 担当工程の見出しセル（列見出しを縦書きに）
 */
function createPhaseHeaderCell(phaseName, width) {
  return new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text: phaseName, bold: true, size: 14 })],
        alignment: AlignmentType.CENTER,
      }),
    ],
    width: { size: width, type: WidthType.PERCENTAGE },
    shading: { fill: 'E8E8E8' },
    borders: tableBorders,
    textDirection: TextDirection.TOP_TO_BOTTOM_RIGHT_TO_LEFT,
    verticalAlign: VerticalAlign.CENTER,
  });
}

/**
 * 担当工程のデータセル（選択した工程に「●」を付ける）
 */
function createPhaseDataCell(isSelected, width) {
  return new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text: isSelected ? '●' : '', size: 18 })],
        alignment: AlignmentType.CENTER,
      }),
    ],
    width: { size: width, type: WidthType.PERCENTAGE },
    borders: tableBorders,
    verticalAlign: VerticalAlign.CENTER,
  });
}

/**
 * 職務経歴テーブルを作成
 */
function createWorkHistoryTable(workHistories) {
  const confirmedHistories = workHistories
    .filter((h) => h.projectName && h.isConfirmed)
    .sort((a, b) => {
      const dateA = new Date(a.startPeriod?.year || 0, (a.startPeriod?.month || 1) - 1);
      const dateB = new Date(b.startPeriod?.year || 0, (b.startPeriod?.month || 1) - 1);
      return dateB - dateA;
    });

  if (confirmedHistories.length === 0) return null;

  const [periodPct, workPct, dutyPct, rolePct, techPct] = WORK_HISTORY_MAIN_COLUMN_PERCENTS;

  const headerRow = new TableRow({
    children: [
      createHeaderCell('期間', periodPct),
      createHeaderCell('稼働', workPct),
      createHeaderCell('業務内容', dutyPct),
      createHeaderCell('役割/規模', rolePct),
      createHeaderCell('言語/FW/MW/ツール等', techPct),
      ...WORK_PHASES.map((phase) => createPhaseHeaderCell(phase, WORK_HISTORY_PHASE_COLUMN_PERCENT)),
    ],
  });

  const dataRows = confirmedHistories.flatMap((history) => {
    const techStack = [history.languages, history.tools].filter(Boolean).join('\n');
    const selectedPhases = Array.isArray(history.phases) ? history.phases : [];

    const dataRow = new TableRow({
      children: [
        createCell(formatPeriod(history), periodPct),
        createCell(calculateWorkDuration(history), workPct, { alignment: AlignmentType.CENTER }),
        new TableCell({
          children: createDutyCellParagraphs(history),
          width: { size: dutyPct, type: WidthType.PERCENTAGE },
          borders: tableBorders,
        }),
        new TableCell({
          children: [
            new Paragraph({
              children: [new TextRun({ text: history.role || '-', size: 20 })],
            }),
            new Paragraph({
              children: createTextRunsWithBreaks(history.scale, { size: 18 }),
            }),
          ],
          width: { size: rolePct, type: WidthType.PERCENTAGE },
          borders: tableBorders,
        }),
        createCell(techStack, techPct),
        ...WORK_PHASES.map((phase) =>
          createPhaseDataCell(selectedPhases.includes(phase), WORK_HISTORY_PHASE_COLUMN_PERCENT)
        ),
      ],
    });

    return [createProjectNameRow(history.projectName), dataRow];
  });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: colWidths(WORK_HISTORY_COLUMN_PERCENTS),
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });
}

/**
 * Wordドキュメントを生成
 */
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
 * 経歴テーブルを作成（配列対応）
 */
function createCareersTable(careers) {
  // 確認済みの経歴を昇順でソート
  const confirmedCareers = careers
    .filter((c) => c.company && c.isConfirmed)
    .sort((a, b) => {
      const dateA = new Date(a.startPeriod?.year || 0, (a.startPeriod?.month || 1) - 1);
      const dateB = new Date(b.startPeriod?.year || 0, (b.startPeriod?.month || 1) - 1);
      return dateA - dateB; // 昇順（古い順）
    });

  if (confirmedCareers.length === 0) return null;

  const headerRow = new TableRow({
    children: [
      createHeaderCell('期間', 40),
      createHeaderCell('職歴', 60),
    ],
  });

  const dataRows = confirmedCareers.map(
    (career) =>
      new TableRow({
        children: [
          createCell(formatCareerPeriod(career), 40),
          createCell(career.company || '-', 60),
        ],
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: colWidths([40, 60]),
    layout: TableLayoutType.FIXED,
    rows: [headerRow, ...dataRows],
  });
}

/**
 * Wordドキュメントを生成
 */
export function generateWordDocument(formData) {
  const { skills, workHistories, careers, selfPR, creationDate } = formData;

  const sections = [];

  // タイトル
  sections.push(
    new Paragraph({
      children: [new TextRun({ text: 'スキルシート', bold: true, size: 36 })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    })
  );

  // 作成日
  sections.push(
    new Paragraph({
      children: [new TextRun({ text: `作成日: ${formatCreationDate(creationDate)}`, size: 20 })],
      alignment: AlignmentType.RIGHT,
      spacing: { after: 400 },
    })
  );

  // 基本情報
  sections.push(createBasicInfoTable(formData));
  sections.push(new Paragraph({ spacing: { after: 400 } }));

  // 経歴
  const careersTable = createCareersTable(careers);
  if (careersTable) {
    sections.push(createSectionHeading('経歴'));
    sections.push(careersTable);
    sections.push(new Paragraph({ spacing: { after: 400 } }));
  }

  // スキル
  const skillsTable = createSkillsTable(skills);
  if (skillsTable) {
    sections.push(createSectionHeading('スキル'));
    sections.push(skillsTable);
    sections.push(new Paragraph({ spacing: { after: 400 } }));
  }

  // 自己PR
  if (selfPR?.selfPR) {
    sections.push(createSectionHeading('自己PR'));
    // 改行を含むテキストを複数のParagraphに分割
    const selfPRLines = selfPR.selfPR.split('\n');
    selfPRLines.forEach((line) => {
      sections.push(
        new Paragraph({
          children: [new TextRun({ text: line || '', size: 20 })],
        })
      );
    });
    // 他セクション（経歴/スキル）と同じスペーサーを入れ、次セクションとの余白を揃える
    sections.push(new Paragraph({ spacing: { after: 400 } }));
  }

  // 職務経歴
  const workHistoryTable = createWorkHistoryTable(workHistories);
  if (workHistoryTable) {
    sections.push(createSectionHeading('職務経歴'));
    sections.push(workHistoryTable);
  }

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            // A4・上下左右1inch(1440twips)。CONTENT_WIDTH(9026)の前提。
            size: { width: 11906, height: 16838 },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children: sections,
      },
    ],
  });

  return doc;
}

/**
 * Wordファイルをダウンロード
 */
export async function downloadWord(formData, fileName) {
  try {
    const doc = generateWordDocument(formData);
    const blob = await Packer.toBlob(doc);
    saveAs(blob, fileName);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

/**
 * Wordファイル名を生成
 */
export function generateWordFileName(formData) {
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

  return `${name}${dateStr}.docx`;
}
