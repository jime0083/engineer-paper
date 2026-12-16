import { useEffect } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { FormProvider } from './context/FormContext';
import MainLayout from './components/layout/MainLayout';
import PublicLayout from './components/layout/PublicLayout';
import ScrollToTop from './components/common/ScrollToTop';
import LegacyPublicRedirect from './components/common/LegacyPublicRedirect';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import AddressPage from './pages/AddressPage';
import ContactPage from './pages/ContactPage';
import SkillsPage from './pages/SkillsPage';
import WorkHistoryPage from './pages/WorkHistoryPage';
import CareerPage from './pages/CareerPage';
import SelfPRPage from './pages/SelfPRPage';
import CreationDatePage from './pages/CreationDatePage';
import ConfirmPage from './pages/ConfirmPage';
import CompletePage from './pages/CompletePage';
import PreviewPage from './pages/PreviewPage';
import { PUBLIC_PAGES, findPublicPage } from './config/publicPages';
import './App.css';

function App() {
  // 公開ページ（/terms, /privacy など。requirements.md §4-2）は HashRouter の外で、
  // 通常URLの中身入りHTMLとして表示する。それ以外（トップ・入力ステップ等）は従来どおり HashRouter。
  const publicPage = findPublicPage(window.location.pathname);

  // 入力画面（#/step/1 等）を直接開いたときにpublic/index.htmlのインラインscriptが
  // #rootを一時的に隠している（problem.txt 問題#29）。この描画が完了した時点
  // （＝実際の画面がDOMに反映された後）でそのクラスを外し、表示する。
  useEffect(() => {
    document.documentElement.classList.remove('app-initial-hidden');
  }, []);

  if (publicPage) {
    const { Component } = publicPage;
    return (
      <PublicLayout>
        <Component />
      </PublicLayout>
    );
  }

  return (
    <FormProvider>
      <HashRouter>
        <ScrollToTop />
        <MainLayout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/step/1" element={<ProfilePage />} />
          <Route path="/step/2" element={<AddressPage />} />
          <Route path="/step/3" element={<ContactPage />} />
          <Route path="/step/4" element={<SkillsPage />} />
          <Route path="/step/5" element={<WorkHistoryPage />} />
          <Route path="/step/6" element={<CareerPage />} />
          <Route path="/step/7" element={<SelfPRPage />} />
          <Route path="/step/8" element={<CreationDatePage />} />
          <Route path="/step/9" element={<ConfirmPage />} />
          <Route path="/step/10" element={<CompletePage />} />
          <Route path="/preview" element={<PreviewPage />} />
          {/* 旧ハッシュURL（#/terms, #/privacy）は通常URLの公開ページへ転送する */}
          {PUBLIC_PAGES.map(({ path }) => (
            <Route
              key={path}
              path={path}
              element={<LegacyPublicRedirect to={`${process.env.PUBLIC_URL}${path}/`} />}
            />
          ))}
        </Routes>
        </MainLayout>
      </HashRouter>
    </FormProvider>
  );
}

export default App;
