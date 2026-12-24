import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFormContext } from '../context/FormContext';
import { FREELANCE_AFFILIATE_URL, CAREER_AFFILIATE_URL } from '../config/affiliateConfig';
import { downloadAsJson } from '../utils/fileHandler';
import { downloadPdf, generateFileName } from '../utils/pdfGenerator';
import { downloadWord, generateWordFileName } from '../utils/wordGenerator';
import { downloadExcel, generateExcelFileName } from '../utils/excelGenerator';
import SkillSheetTemplate from '../components/pdf/SkillSheetTemplate';
import Button from '../components/common/Button';
import Alert from '../components/common/Alert';
import LoadingSpinner from '../components/common/LoadingSpinner';
import StepIndicator from '../components/common/StepIndicator';
import ProgressBar from '../components/common/ProgressBar';
import './StepPage.css';
import './CompletePage.css';

/**
 * ステップ9 - 完了画面
 */
function CompletePage() {
  const navigate = useNavigate();
  const { formData, getExportData } = useFormContext();
  const templateRef = useRef(null);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const isDownloading = isDownloadingPdf || isDownloadingWord || isDownloadingExcel;

  // requirements.md §4-2・problem.txt 問題#34: 2つの提携先URLが両方設定されたときだけ
  // 「おすすめサービス」の見出し・ボタンを表示する（未設定の間は見出しごと描画しない）。
  const showAffiliateSection = Boolean(FREELANCE_AFFILIATE_URL) && Boolean(CAREER_AFFILIATE_URL);

  const handleDownloadPDF = async () => {
    if (!templateRef.current) return;

    setIsDownloadingPdf(true);
    setError(null);
    setSuccess(null);

    try {
      const fileName = generateFileName(formData);
      const result = await downloadPdf(templateRef.current, fileName);

      if (result.success) {
        setSuccess('PDFをダウンロードしました');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error || 'PDFのダウンロードに失敗しました');
      }
    } catch (err) {
      setError('PDFの生成中にエラーが発生しました');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handleDownloadWord = async () => {
    setIsDownloadingWord(true);
    setError(null);
    setSuccess(null);

    try {
      const fileName = generateWordFileName(formData);
      const result = await downloadWord(formData, fileName);

      if (result.success) {
        setSuccess('Wordファイルをダウンロードしました');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error || 'Wordファイルのダウンロードに失敗しました');
      }
    } catch (err) {
      setError('Wordファイルの生成中にエラーが発生しました');
    } finally {
      setIsDownloadingWord(false);
    }
  };

  const handleDownloadExcel = async () => {
    setIsDownloadingExcel(true);
    setError(null);
    setSuccess(null);

    try {
      const fileName = generateExcelFileName(formData);
      const result = await downloadExcel(formData, fileName);

      if (result.success) {
        setSuccess('Excelファイルをダウンロードしました');
        setTimeout(() => setSuccess(null), 3000);
      } else {
        setError(result.error || 'Excelファイルのダウンロードに失敗しました');
      }
    } catch (err) {
      setError('Excelファイルの生成中にエラーが発生しました');
    } finally {
      setIsDownloadingExcel(false);
    }
  };

  const handleSaveData = () => {
    try {
      const exportData = getExportData();
      downloadAsJson(exportData);
      setSuccess('データを保存しました');
      setError(null);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError('ファイルの保存に失敗しました');
      setSuccess(null);
    }
  };

  const handleBackToHome = () => {
    navigate('/');
  };

  return (
    <div className="step-page">
      <StepIndicator currentStep={9} />
      <ProgressBar currentStep={9} />

      <div className="step-page-content">
        <h2 className="step-page-title">完了</h2>

        {error && (
          <Alert type="error" message={error} onClose={() => setError(null)} />
        )}

        {success && (
          <Alert type="success" message={success} onClose={() => setSuccess(null)} />
        )}

        <div className="complete-section">
          <div className="complete-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="16 8 10 16 7 13" />
            </svg>
          </div>
          <h3 className="complete-message">スキルシートの作成が完了しました</h3>
          <p className="complete-description">
            下のボタンからPDFをダウンロードするか、
            入力データをファイルに保存して次回利用することができます。
          </p>

          <div className="complete-actions">
            <Button
              variant="primary"
              size="large"
              onClick={handleDownloadPDF}
              disabled={isDownloading}
            >
              {isDownloadingPdf ? 'ダウンロード中...' : 'PDFでダウンロード'}
            </Button>
            <Button
              variant="primary"
              size="large"
              className="button--word"
              onClick={handleDownloadWord}
              disabled={isDownloading}
            >
              {isDownloadingWord ? 'ダウンロード中...' : 'Wordファイルで保存'}
            </Button>
            <Button
              variant="primary"
              size="large"
              className="button--excel"
              onClick={handleDownloadExcel}
              disabled={isDownloading}
            >
              {isDownloadingExcel ? 'ダウンロード中...' : 'Excelファイルで保存'}
            </Button>
            <Button variant="secondary" size="large" onClick={handleSaveData}>
              入力情報をファイルで保存
            </Button>
          </div>

          {showAffiliateSection && (
            <div className="affiliate-section">
              <h4 className="affiliate-title">おすすめサービス</h4>
              <div className="affiliate-links">
                <a
                  href={FREELANCE_AFFILIATE_URL}
                  className="affiliate-link affiliate-link--freelance"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="affiliate-link-text">案件を探しているフリーランスの方はこちら</span>
                </a>
                <a
                  href={CAREER_AFFILIATE_URL}
                  className="affiliate-link affiliate-link--career"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="affiliate-link-text">転職を考えている方はこちら</span>
                </a>
              </div>
            </div>
          )}

          <div className="complete-back">
            <Button variant="secondary" onClick={handleBackToHome}>
              トップページに戻る
            </Button>
          </div>
        </div>
      </div>

      {/* PDF生成用の非表示テンプレート */}
      <div className="pdf-template-hidden">
        <div ref={templateRef}>
          <SkillSheetTemplate formData={formData} />
        </div>
      </div>

      {/* ローディングオーバーレイ */}
      {isDownloading && (
        <div className="complete-loading-overlay">
          <LoadingSpinner
            size="large"
            text={
              isDownloadingPdf
                ? 'PDFを生成中...'
                : isDownloadingWord
                  ? 'Wordファイルを生成中...'
                  : 'Excelファイルを生成中...'
            }
          />
        </div>
      )}
    </div>
  );
}

export default CompletePage;
