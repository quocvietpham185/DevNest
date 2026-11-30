import { lazy, Suspense } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Navbar } from "./components/Navbar";
import { TagOnboardingModal } from "./components/TagOnboardingModal";
import { Home } from "./pages/Home";
import { Login } from "./pages/Login";
import { NewProject } from "./pages/NewProject";
import { Collaborations } from "./pages/Collaborations";
import { ChallengeDetail, Challenges } from "./pages/Challenges";
import { ProjectDetail } from "./pages/ProjectDetail";
import { QuestionList } from "./pages/QuestionList";
import { NewQuestion } from "./pages/NewQuestion";
import { ShareRepo } from "./pages/ShareRepo";
import { RepoList } from "./pages/RepoList";
import { Profile } from "./pages/Profile";
import { EditProfile } from "./pages/EditProfile";
import { Search } from "./pages/Search";
import { Admin } from "./pages/Admin";
import { useAccountStatus } from "./hooks/useAccountStatus";
import { NotFound } from "./pages/NotFound";

const NewPost = lazy(() => import("./pages/NewPost").then(({ NewPost }) => ({ default: NewPost })));
const EditContent = lazy(() => import("./pages/EditContent").then(({ EditContent }) => ({ default: EditContent })));
const PostDetail = lazy(() => import("./pages/PostDetail").then(({ PostDetail }) => ({ default: PostDetail })));
const QuestionDetail = lazy(() => import("./pages/QuestionDetail").then(({ QuestionDetail }) => ({ default: QuestionDetail })));
const RepoDetail = lazy(() => import("./pages/RepoDetail").then(({ RepoDetail }) => ({ default: RepoDetail })));
const Pulse = lazy(() => import("./pages/Pulse").then(({ Pulse }) => ({ default: Pulse })));
const TrendingRepos = lazy(() => import("./pages/TrendingRepos").then(({ TrendingRepos }) => ({ default: TrendingRepos })));

function PageFallback() {
  const { t } = useTranslation();
  return (
    <div role="status" className="space-y-4 py-6">
      <div className="skeleton-shimmer h-7 w-52 rounded-md bg-[#EAEAEA] dark:bg-[#232321]" />
      <div className="skeleton-shimmer h-28 w-full rounded-[10px] bg-[#EAEAEA]/70 dark:bg-[#1D1D1B]" />
      <span className="sr-only">{t("app.loadingPage")}</span>
    </div>
  );
}

export function App() {
  const { t } = useTranslation();
  const { isBanned, bannedReason } = useAccountStatus();
  const location = useLocation();

  return (
    <div className="relative flex min-h-screen flex-col bg-[#F7F6F3] text-[#2F3437] dark:bg-[#111110] dark:text-[#E3E2DE]">
      <div aria-hidden="true" className="ambient-spot" />

      <Navbar />
      <TagOnboardingModal />

      {isBanned && (
        <div
          role="alert"
          className="relative z-10 border-b border-[#F3D2D5] bg-[#FDEBEC] px-6 py-3 text-center text-sm text-[#9F2F2D] dark:border-[#4A2224] dark:bg-[#2B1516] dark:text-[#F5B5B7]"
        >
          {t("app.bannedNotice")}
          {bannedReason && <> {t("app.bannedReason", { reason: bannedReason })}</>}
        </div>
      )}
      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<PageFallback />}>
          <div key={location.pathname} className="animate-page-enter">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/blog/new" element={<NewPost />} />
              <Route path="/blog/:id" element={<PostDetail />} />
              <Route path="/projects/new" element={<NewProject />} />
              <Route path="/collaborations" element={<Collaborations />} />
              <Route path="/challenges" element={<Challenges />} />
              <Route path="/challenges/:id" element={<ChallengeDetail />} />
              <Route path="/pulse" element={<Pulse />} />
              <Route path="/projects/:id" element={<ProjectDetail />} />
              <Route path="/questions" element={<QuestionList />} />
              <Route path="/questions/new" element={<NewQuestion />} />
              <Route path="/questions/:id" element={<QuestionDetail />} />
              <Route path="/share-repo" element={<ShareRepo />} />
              <Route path="/repos" element={<RepoList />} />
              <Route path="/repos/trending" element={<TrendingRepos />} />
              <Route path="/repos/:id" element={<RepoDetail />} />
              <Route path="/post/:id/edit" element={<EditContent />} />
              <Route path="/project/:id/edit" element={<EditContent />} />
              <Route path="/question/:id/edit" element={<EditContent />} />
              <Route path="/repo/:id/edit" element={<EditContent />} />
              <Route path="/u/:username" element={<Profile />} />
              <Route path="/settings/profile" element={<EditProfile />} />
              <Route path="/search" element={<Search />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </div>
        </Suspense>
      </main>

      <footer className="relative z-10 border-t border-[#EAEAEA] bg-[#FFFFFF]/80 px-5 py-8 text-xs text-[#787774] dark:border-[#2A2A28] dark:bg-[#161615]/80 dark:text-[#9B9A97] sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-editorial text-sm font-medium text-[#111111] dark:text-[#F5F4F0]">DevNest</span>
            <span className="text-[#D6D5D0] dark:text-[#3A3A36]">/</span>
            <span>{t("app.footerTagline")}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/" className="transition-colors hover:text-[#111111] dark:hover:text-[#F5F4F0]">{t("nav.feed")}</Link>
            <Link to="/questions" className="transition-colors hover:text-[#111111] dark:hover:text-[#F5F4F0]">{t("nav.qa")}</Link>
            <Link to="/repos" className="transition-colors hover:text-[#111111] dark:hover:text-[#F5F4F0]">{t("nav.repos")}</Link>
            <Link to="/collaborations" className="transition-colors hover:text-[#111111] dark:hover:text-[#F5F4F0]">{t("nav.collaborations")}</Link>
            <Link to="/search" className="transition-colors hover:text-[#111111] dark:hover:text-[#F5F4F0]">{t("search.eyebrow")}</Link>
            <span className="hidden items-center gap-1 text-[11px] sm:inline-flex">
              <kbd>/</kbd>
              <span>{t("app.quickSearchHint")}</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
