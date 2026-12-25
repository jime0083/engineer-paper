import React from 'react';
import WORK_PHASES from '../../config/workPhases';
import './SkillSheetTemplate.css';

/**
 * スキルシートPDFテンプレート
 * A4サイズ（210mm x 297mm）に最適化されたレイアウト
 * 各ページを個別にレンダリングしてページまたぎを防止
 */

// ページ定数（ピクセル単位）
const PAGE_HEIGHT = 1123; // A4高さ
const PADDING = 30;
const CONTENT_HEIGHT = PAGE_HEIGHT - PADDING * 2; // 1063px

// 要素の高さ（推定値）
const HEADER_HEIGHT = 50;
const BASIC_INFO_ROW_HEIGHT = 35;
const SECTION_TITLE_HEIGHT = 35;
const TABLE_HEADER_HEIGHT = 35;
const SKILL_ROW_HEIGHT = 35;
const SELF_PR_BASE_HEIGHT = 50;
const SELF_PR_LINE_HEIGHT = 15;

// 職務経歴テーブルの列数（期間・稼働・業務内容・役割/規模・言語等の5列 + 担当工程の列数分、requirements.md §4b-2）
const WORK_HISTORY_TOTAL_COLUMNS = 5 + WORK_PHASES.length;

// 職務経歴テーブルの列幅（px）。担当工程7列を右端に追加する分、他の列をやや狭くしている（requirements.md §4b-2）
const WORK_HISTORY_COLUMN_WIDTH = {
  period: 60,
  duration: 42,
  role: 58,
  tech: 108,
  phase: 20,
};

// 担当工程は縦書き見出し（1文字ずつ積んだspan）のぶん、職務経歴テーブルのヘッダーだけ
// 他のテーブルより高くする。最長の工程名（5文字。例: 実装・単体/結合テスト/保守・運用）で
// 上下に余白を残して文字が欠けないようにした実測の行の高さ（約75px）に安全マージンを足した値
const WORK_HISTORY_TABLE_HEADER_HEIGHT = 80;

// プロジェクト名の行（横幅いっぱい・大きめ太字）の高さ。
// プロジェクト名は文字数の上限が無いため、長い場合は折り返しを見積もって行を高くする（安全側に倒す）
const PROJECT_NAME_ROW_MIN_HEIGHT = 34;
const PROJECT_NAME_CHARS_PER_LINE = 40;
const PROJECT_NAME_LINE_HEIGHT = 18; // フォントサイズ13px・line-height1.4相当
const PROJECT_NAME_V_PADDING = 16; // セルの上下パディング（8px×2）

// 業務内容セル（【概要】【担当範囲】【業務内容】）の折り返し推定に使う値。
// 実際の文字幅より少なめに見積もることで、行数を少なく見積もって文字が欠けることを防ぐ（安全側に倒す）
const WORK_CONTENT_CHARS_PER_LINE = 26;
const WORK_CONTENT_LINE_HEIGHT = 14; // セルのフォントサイズ10px・line-height1.4相当
const WORK_CONTENT_FIELD_GAP = 4; // 見出しブロック間の余白
const WORK_CONTENT_CELL_V_PADDING = 16; // セルの上下パディング（8px×2）
const WORK_HISTORY_DATA_ROW_MIN_HEIGHT = 56; // 業務内容が空のときなどの最小の行の高さ

/**
 * 業務内容セル用の、空でない項目（概要・担当範囲・業務内容）だけを並び順で返す（requirements.md §4b-2）
 * 空欄の項目は見出しごと表示しない
 */
function buildWorkContentFields(history) {
  const fields = [
    { key: 'summary', label: '【概要】', text: history.summary },
    { key: 'scope', label: '【担当範囲】', text: history.scope },
    { key: 'duties', label: '【業務内容】', text: history.duties },
  ];
  return fields.filter((field) => field.text && field.text.trim().length > 0);
}

/**
 * 1項目（見出し＋本文）がセル内で折り返される行数を見積もる。
 * 見出しのあとで改行し、本文は次の行から表示する（requirements.md §4b-2）ため、
 * 見出し自体の1行＋本文の折り返し行数を返す（見出しは「【概要】」等の短い固定文言のため、
 * 見出し自体の折り返しは考慮しない）
 */
function estimateFieldLines(text) {
  const HEADING_LINE_COUNT = 1;
  const textLines = (text || '').split('\n').reduce((total, line) => {
    return total + Math.max(1, Math.ceil(line.length / WORK_CONTENT_CHARS_PER_LINE));
  }, 0);
  return HEADING_LINE_COUNT + textLines;
}

/**
 * プロジェクト名の行の高さを見積もる（文字数の上限が無いため、折り返しを考慮する）
 */
function estimateProjectNameRowHeight(projectName) {
  const length = (projectName || '').length;
  const lines = Math.max(1, Math.ceil(length / PROJECT_NAME_CHARS_PER_LINE));
  return Math.max(PROJECT_NAME_ROW_MIN_HEIGHT, lines * PROJECT_NAME_LINE_HEIGHT + PROJECT_NAME_V_PADDING);
}

/**
 * 1プロジェクト分（プロジェクト名の行＋データ行）の高さを見積もる。
 * プロジェクト名の行とデータ行は1つの単位として扱い、途中でページをまたがせない
 */
function estimateWorkHistoryUnitHeight(history) {
  const fields = buildWorkContentFields(history);
  const totalLines = fields.reduce((sum, field) => sum + estimateFieldLines(field.text), 0);
  const contentInnerHeight = totalLines * WORK_CONTENT_LINE_HEIGHT + fields.length * WORK_CONTENT_FIELD_GAP;
  const dataRowHeight = Math.max(
    WORK_HISTORY_DATA_ROW_MIN_HEIGHT,
    contentInnerHeight + WORK_CONTENT_CELL_V_PADDING
  );
  return estimateProjectNameRowHeight(history.projectName) + dataRowHeight;
}

function SkillSheetTemplate({ formData }) {
  const { profile, address, contact, skills, workHistories, careers, selfPR, creationDate } = formData;

  // ヘルパー関数
  const calculateAge = () => {
    const { birthDate } = profile;
    if (!birthDate?.year || !birthDate?.month || !birthDate?.day) return '';
    const today = new Date();
    const birth = new Date(birthDate.year, birthDate.month - 1, birthDate.day);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const formatBirthDate = () => {
    const { birthDate } = profile;
    if (!birthDate?.year || !birthDate?.month || !birthDate?.day) return '';
    return `${birthDate.year}年${birthDate.month}月${birthDate.day}日`;
  };

  const formatCreationDate = () => {
    const date = creationDate?.creationDate;
    if (!date?.year || !date?.month || !date?.day) {
      const now = new Date();
      return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    }
    return `${date.year}年${date.month}月${date.day}日`;
  };

  const formatGender = () => {
    const genderMap = { male: '男性', female: '女性', other: 'その他', 'no-answer': '-' };
    return genderMap[profile.gender] || '-';
  };

  const formatAddress = () => {
    const parts = [];
    if (address.prefecture) parts.push(address.prefecture);
    if (address.city) parts.push(address.city);
    if (address.address) parts.push(address.address);
    return parts.join(' ') || '-';
  };

  const calculateWorkDuration = (history) => {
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
    const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 +
                   (endDate.getMonth() - startDate.getMonth()) + 1;
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    if (years > 0 && remainingMonths > 0) return `${years}年${remainingMonths}ヶ月`;
    if (years > 0) return `${years}年`;
    return `${remainingMonths}ヶ月`;
  };

  const formatPeriod = (history) => {
    const { startPeriod, endPeriod, isCurrentJob } = history;
    if (!startPeriod?.year || !startPeriod?.month) return { start: '', end: '' };
    const start = `${startPeriod.year}/${String(startPeriod.month).padStart(2, '0')}`;
    let end = '';
    if (isCurrentJob) {
      end = '現在';
    } else if (endPeriod?.year && endPeriod?.month) {
      end = `${endPeriod.year}/${String(endPeriod.month).padStart(2, '0')}`;
    }
    return { start, end };
  };

  const formatCareerPeriod = (career) => {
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
  };

  // 確認済みの経歴（時系列昇順でソート）
  const confirmedCareers = careers
    .filter(c => c.company && c.isConfirmed)
    .sort((a, b) => {
      const dateA = new Date(a.startPeriod?.year || 0, (a.startPeriod?.month || 1) - 1);
      const dateB = new Date(b.startPeriod?.year || 0, (b.startPeriod?.month || 1) - 1);
      return dateA - dateB; // 昇順（古い順）
    });

  // データ準備
  const confirmedSkills = skills.filter(s => s.name && s.isConfirmed);
  const confirmedHistories = workHistories
    .filter(h => h.projectName && h.isConfirmed)
    .sort((a, b) => {
      const dateA = new Date(a.startPeriod?.year || 0, (a.startPeriod?.month || 1) - 1);
      const dateB = new Date(b.startPeriod?.year || 0, (b.startPeriod?.month || 1) - 1);
      return dateB - dateA;
    });

  // 自己PRの高さを推定
  const estimateSelfPRHeight = () => {
    if (!selfPR.selfPR) return 0;
    const lines = selfPR.selfPR.split('\n').length;
    const charLines = Math.ceil(selfPR.selfPR.length / 80);
    return SECTION_TITLE_HEIGHT + SELF_PR_BASE_HEIGHT + Math.max(lines, charLines) * SELF_PR_LINE_HEIGHT;
  };

  /**
   * ページ構造を計算
   */
  const calculatePages = () => {
    const pages = [];
    let currentPage = { elements: [], usedHeight: 0 };

    // ヘッダーセクションを追加
    const addToPage = (element, height) => {
      if (currentPage.usedHeight + height > CONTENT_HEIGHT) {
        // 現在のページを確定し、新しいページを開始
        pages.push(currentPage);
        currentPage = { elements: [], usedHeight: 0 };
      }
      currentPage.elements.push(element);
      currentPage.usedHeight += height;
    };

    // 1. ヘッダー（タイトル + 作成日）
    addToPage({ type: 'header' }, HEADER_HEIGHT);

    // 2. 基本情報テーブル
    addToPage({ type: 'basicInfo' }, BASIC_INFO_ROW_HEIGHT * 6);

    // 3. 経歴セクション
    if (confirmedCareers.length > 0) {
      const careerHeight = SECTION_TITLE_HEIGHT + TABLE_HEADER_HEIGHT + (confirmedCareers.length * BASIC_INFO_ROW_HEIGHT);
      addToPage({ type: 'careers' }, careerHeight);
    }

    // 4. スキルセクション
    if (confirmedSkills.length > 0) {
      const skillsHeight = SECTION_TITLE_HEIGHT + TABLE_HEADER_HEIGHT + (confirmedSkills.length * SKILL_ROW_HEIGHT);
      addToPage({ type: 'skills' }, skillsHeight);
    }

    // 4. 自己PR
    if (selfPR.selfPR) {
      addToPage({ type: 'selfPR' }, estimateSelfPRHeight());
    }

    // 5. 職務経歴
    if (confirmedHistories.length > 0) {
      // セクションタイトル + テーブルヘッダー
      const workHistoryHeaderHeight = SECTION_TITLE_HEIGHT + WORK_HISTORY_TABLE_HEADER_HEIGHT;
      const firstUnitHeight = estimateWorkHistoryUnitHeight(confirmedHistories[0]);

      // 最初の職務経歴ヘッダー＋1件目（プロジェクト名の行＋データ行）がページに収まるかチェック
      if (currentPage.usedHeight + workHistoryHeaderHeight + firstUnitHeight > CONTENT_HEIGHT) {
        // 収まらない場合、新しいページから開始
        pages.push(currentPage);
        currentPage = { elements: [], usedHeight: 0 };
      }

      // 職務経歴ヘッダーを追加
      addToPage({ type: 'workHistoryHeader' }, workHistoryHeaderHeight);

      // 各プロジェクト（プロジェクト名の行＋データ行を1つの単位として扱い、途中でページをまたがせない）
      for (let i = 0; i < confirmedHistories.length; i++) {
        const history = confirmedHistories[i];
        const unitHeight = estimateWorkHistoryUnitHeight(history);

        // このプロジェクトが現在のページに収まるかチェック
        if (currentPage.usedHeight + unitHeight > CONTENT_HEIGHT) {
          // 収まらない場合、新しいページを開始
          pages.push(currentPage);
          currentPage = { elements: [], usedHeight: 0 };

          // 新しいページにテーブルヘッダーを追加
          currentPage.elements.push({ type: 'workHistoryTableHeader' });
          currentPage.usedHeight += WORK_HISTORY_TABLE_HEADER_HEIGHT;
        }

        currentPage.elements.push({ type: 'workHistoryRow', data: history });
        currentPage.usedHeight += unitHeight;
      }
    }

    // 最後のページを追加
    if (currentPage.elements.length > 0) {
      pages.push(currentPage);
    }

    return pages;
  };

  const pages = calculatePages();

  // レンダリング用コンポーネント
  const renderHeader = () => (
    <div className="skillsheet-header">
      <h1 className="skillsheet-title">スキルシート</h1>
      <div className="skillsheet-date">作成日: {formatCreationDate()}</div>
    </div>
  );

  const renderBasicInfo = () => (
    <table className="skillsheet-table skillsheet-basic-info">
      <tbody>
        <tr>
          <th>氏名</th>
          <td className="name-cell">{profile.lastName} {profile.firstName}</td>
          <th>ふりがな</th>
          <td>{profile.lastNameKana} {profile.firstNameKana}</td>
        </tr>
        <tr>
          <th>性別</th>
          <td>{formatGender()}</td>
          <th>生年月日</th>
          <td>{formatBirthDate()}</td>
        </tr>
        <tr>
          <th>年齢</th>
          <td>{calculateAge() ? `${calculateAge()}歳` : '-'}</td>
          <th>最寄駅</th>
          <td>{address.nearestStation || '-'}</td>
        </tr>
        <tr>
          <th>住所</th>
          <td colSpan="3">{formatAddress()}</td>
        </tr>
        <tr>
          <th>電話番号</th>
          <td>{contact?.phone || '-'}</td>
          <th>メール</th>
          <td>{contact?.email || '-'}</td>
        </tr>
        <tr>
          <th>資格</th>
          <td colSpan="3">{profile.qualifications || '-'}</td>
        </tr>
      </tbody>
    </table>
  );

  const renderCareers = () => (
    <>
      <h2 className="skillsheet-section-title">経歴</h2>
      <table className="skillsheet-table skillsheet-career">
        <thead>
          <tr>
            <th>期間</th>
            <th>職歴</th>
          </tr>
        </thead>
        <tbody>
          {confirmedCareers.map((career) => (
            <tr key={career.id}>
              <td>{formatCareerPeriod(career)}</td>
              <td>{career.company || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );

  const renderSkills = () => (
    <>
      <h2 className="skillsheet-section-title">スキル</h2>
      <table className="skillsheet-table skillsheet-skills">
        <thead>
          <tr>
            <th>スキル</th>
            <th>経験年数</th>
            <th>習熟度・説明</th>
          </tr>
        </thead>
        <tbody>
          {confirmedSkills.map((skill) => (
            <tr key={skill.id}>
              <td>{skill.name}</td>
              <td className="center-cell">{skill.experience}</td>
              <td>{skill.description || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );

  const renderSelfPR = () => (
    <>
      <h2 className="skillsheet-section-title">自己PR</h2>
      <div className="skillsheet-selfpr">{selfPR.selfPR}</div>
    </>
  );

  const renderWorkHistoryHeader = () => (
    <>
      <h2 className="skillsheet-section-title">職務経歴</h2>
      {renderWorkHistoryTableHeader()}
    </>
  );

  // 職務経歴テーブルの列幅（colgroup）。プロジェクト名の行（全列結合）・ヘッダー行・データ行で
  // 同じ列幅になるよう、どのテーブルでも必ずこのcolgroupを先頭に置く
  const renderWorkHistoryColGroup = () => (
    <colgroup>
      <col style={{ width: `${WORK_HISTORY_COLUMN_WIDTH.period}px` }} />
      <col style={{ width: `${WORK_HISTORY_COLUMN_WIDTH.duration}px` }} />
      <col />
      <col style={{ width: `${WORK_HISTORY_COLUMN_WIDTH.role}px` }} />
      <col style={{ width: `${WORK_HISTORY_COLUMN_WIDTH.tech}px` }} />
      {WORK_PHASES.map((phase) => (
        <col key={phase} style={{ width: `${WORK_HISTORY_COLUMN_WIDTH.phase}px` }} />
      ))}
    </colgroup>
  );

  const renderWorkHistoryTableHeader = () => (
    <table className="skillsheet-table skillsheet-work-history">
      {renderWorkHistoryColGroup()}
      <thead>
        <tr>
          <th>期間</th>
          <th>稼働</th>
          <th>業務内容</th>
          <th>役割/規模</th>
          <th>言語/FW/MW/ツール等</th>
          {WORK_PHASES.map((phase) => (
            <th key={phase} className="work-phase-header">
              {phase.split('').map((char, charIndex) => (
                <span key={charIndex} className="work-phase-header-char">{char}</span>
              ))}
            </th>
          ))}
        </tr>
      </thead>
    </table>
  );

  const renderWorkHistoryRow = (history) => {
    const period = formatPeriod(history);
    const contentFields = buildWorkContentFields(history);
    const selectedPhases = history.phases || [];
    return (
      <table className="skillsheet-table skillsheet-work-history skillsheet-work-history-row">
        {renderWorkHistoryColGroup()}
        <tbody>
          <tr>
            <td className="project-name-row" colSpan={WORK_HISTORY_TOTAL_COLUMNS}>
              {history.projectName}
            </td>
          </tr>
          <tr>
            <td className="period-cell">
              <span className="period-start">{period.start}</span>
              <span className="period-separator">～</span>
              <span className="period-end">{period.end}</span>
            </td>
            <td className="center-cell">{calculateWorkDuration(history)}</td>
            <td className="content-cell">
              {contentFields.map((field) => (
                <div key={field.key} className="work-content-field">
                  <span className="work-content-label">{field.label}</span>
                  <span className="work-content-text">{field.text}</span>
                </div>
              ))}
            </td>
            <td className="role-cell">
              <div>{history.role || '-'}</div>
              {history.scale && <div className="scale">{history.scale}</div>}
            </td>
            <td className="tech-cell">
              {history.languages && <div>{history.languages}</div>}
              {history.tools && <div>{history.tools}</div>}
            </td>
            {WORK_PHASES.map((phase) => (
              <td key={phase} className="phase-cell">
                {selectedPhases.includes(phase) ? '●' : ''}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    );
  };

  const renderElement = (element) => {
    switch (element.type) {
      case 'header':
        return renderHeader();
      case 'basicInfo':
        return renderBasicInfo();
      case 'careers':
        return renderCareers();
      case 'skills':
        return renderSkills();
      case 'selfPR':
        return renderSelfPR();
      case 'workHistoryHeader':
        return renderWorkHistoryHeader();
      case 'workHistoryTableHeader':
        return renderWorkHistoryTableHeader();
      case 'workHistoryRow':
        return renderWorkHistoryRow(element.data);
      default:
        return null;
    }
  };

  return (
    <div className="skillsheet-pages">
      {pages.map((page, pageIndex) => (
        <div key={pageIndex} className="skillsheet-page">
          <div className="skillsheet-page-content">
            {page.elements.map((element, elementIndex) => (
              <React.Fragment key={`${pageIndex}-${elementIndex}`}>
                {renderElement(element)}
              </React.Fragment>
            ))}
          </div>
          <div className="skillsheet-page-number">
            {pageIndex + 1} / {pages.length}
          </div>
        </div>
      ))}
    </div>
  );
}

export default SkillSheetTemplate;
