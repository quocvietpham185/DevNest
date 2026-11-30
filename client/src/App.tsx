import { lazy, Suspense } from "react";
import { Link, Route, Routes } from "react-router-dom";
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

export function App() {
  const { isBanned, bannedReason } = useAccountStatus();
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 dark:bg-black">
      <Navbar />
      <TagOnboardingModal />
      {isBanned && (
        <div role="alert" className="bg-red-50 px-6 py-3 text-center text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200">
          Tài khoản của bạn đã bị khóa nên không thể đăng bài, bình luận hay báo cáo.
          {bannedReason && <> Lý do: {bannedReason}</>}
        </div>
      )}
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">
        <Suspense fallback={<p role="status" className="text-sm text-zinc-500">Đang tải trang...</p>}>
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
        </Suspense>
      </main>
      <footer className="border-t border-zinc-200 bg-white/60 px-6 py-6 text-xs text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-800 dark:text-zinc-200">DevNest</span>
            <span>· Cộng đồng chia sẻ kiến thức, dự án và mã nguồn mở cho lập trình viên.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-zinc-800 dark:hover:text-zinc-200">Feed</Link>
            <Link to="/questions" className="hover:text-zinc-800 dark:hover:text-zinc-200">Q&amp;A</Link>
            <Link to="/repos" className="hover:text-zinc-800 dark:hover:text-zinc-200">Repos</Link>
            <Link to="/search" className="hover:text-zinc-800 dark:hover:text-zinc-200">Tìm kiếm</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
