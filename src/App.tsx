import { Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { DefaultProviders } from "./components/providers/default.tsx";
import AppLayout from "./components/app-layout.tsx";
import PublicLayout from "./components/public-layout.tsx";
import PageFallback from "./components/page-fallback.tsx";
import AuthCallback from "./pages/auth/Callback.tsx";
import SignInPage from "./pages/auth/SignIn.tsx";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import RouteMeta from "./components/route-meta.tsx";
import ScrollToTop from "./components/scroll-to-top.tsx";
import { useServiceWorker } from "@/hooks/use-service-worker.ts";
import { lazyPage, prefetchWhenIdle } from "@/lib/lazy-page.ts";

// The landing page and sign-in stay in the first download; every other page loads when opened.
const loadDashboard = () => import("./pages/dashboard/page.tsx");
const loadLearn = () => import("./pages/learn/page.tsx");
const loadClasses = () => import("./pages/classes/page.tsx");
const loadLibrary = () => import("./pages/library/page.tsx");
const loadCampus = () => import("./pages/campus/page.tsx");
const loadAdmissions = () => import("./pages/admissions/page.tsx");
const loadBowo = () => import("./pages/bowo/page.tsx");
const loadMessages = () => import("./pages/messages/page.tsx");
const loadAssessments = () => import("./pages/assessments/page.tsx");

// Warm the pages people open most, in the order they usually open them.
prefetchWhenIdle([loadDashboard, loadLearn, loadClasses, loadLibrary, loadCampus, loadAdmissions, loadBowo, loadMessages, loadAssessments]);

const VerifyPage = lazyPage(() => import("./pages/verify/page.tsx"));
const CertificatePage = lazyPage(() => import("./pages/certificate/page.tsx"));
const CampusPage = lazyPage(loadCampus);
const AdmissionsPage = lazyPage(loadAdmissions);
const ApplyPage = lazyPage(() => import("./pages/admissions/apply/page.tsx"));
const LearnPage = lazyPage(loadLearn);
const CoursePage = lazyPage(() => import("./pages/learn/course/page.tsx"));
const ClassesPage = lazyPage(loadClasses);
const ClassDetailPage = lazyPage(() => import("./pages/classes/detail/page.tsx"));
const BlueprintPage = lazyPage(() => import("./pages/blueprint/page.tsx"));
const ResultsPage = lazyPage(() => import("./pages/results/page.tsx"));
const ProgressPage = lazyPage(() => import("./pages/progress/page.tsx"));
const AdminPage = lazyPage(() => import("./pages/admin/page.tsx"));
const ChapelPage = lazyPage(() => import("./pages/campus/chapel/page.tsx"));
const ChapelStudyPage = lazyPage(() => import("./pages/campus/chapel/study/page.tsx"));
const GameCentrePage = lazyPage(() => import("./pages/campus/games/page.tsx"));
const LibraryPage = lazyPage(loadLibrary);
const SquarePage = lazyPage(() => import("./pages/square/page.tsx"));
const RoomPage = lazyPage(() => import("./pages/rooms/room/page.tsx"));
const TribePage = lazyPage(() => import("./pages/square/tribe/page.tsx"));
const SettingsPage = lazyPage(() => import("./pages/settings/page.tsx"));
const NotificationsPage = lazyPage(() => import("./pages/notifications/page.tsx"));
const ContactPage = lazyPage(() => import("./pages/contact/page.tsx"));
const AssessmentsPage = lazyPage(loadAssessments);
const AttemptPage = lazyPage(() => import("./pages/assessments/attempt/page.tsx"));
const DashboardPage = lazyPage(loadDashboard);
const WelcomePage = lazyPage(() => import("./pages/welcome/page.tsx"));
const MessagesPage = lazyPage(loadMessages);
const BowoPage = lazyPage(loadBowo);
const BowoProfilePage = lazyPage(() => import("./pages/bowo/profile/page.tsx"));
const TeachingsPage = lazyPage(() => import("./pages/bowo/teachings/page.tsx"));
const DopePage = lazyPage(() => import("./pages/dope/page.tsx"));
const AboutPage = lazyPage(() => import("./pages/about/page.tsx"));
const HelpPage = lazyPage(() => import("./pages/help/page.tsx"));
const PoliciesPage = lazyPage(() => import("./pages/policies/page.tsx"));
const VacanciesPage = lazyPage(() => import("./pages/vacancies/page.tsx"));
const PolicyPage = lazyPage(() => import("./pages/policies/policy-page.tsx"));
const PurposeProgrammePage = lazyPage(() => import("./pages/guides/purpose-programme.tsx"));
const DiscoverPurposePage = lazyPage(() => import("./pages/guides/discover-your-purpose.tsx"));
const PaymentsPage = lazyPage(() => import("./pages/payments/page.tsx"));
const PaymentCallbackPage = lazyPage(() => import("./pages/payments/callback/page.tsx"));

export default function App() {
  useServiceWorker();
  return (
    <DefaultProviders>
      <BrowserRouter>
        <ScrollToTop />
        <RouteMeta />
        {/* Layouts render their own Suspense around the page, so headers and menus never flash. */}
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/signin" element={<SignInPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/dope" element={<DopePage />} />
            <Route path="/gallery" element={<Navigate to="/dope" replace />} />
            <Route element={<PublicLayout />}>
              <Route path="/about" element={<AboutPage />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/policies" element={<PoliciesPage />} />
              <Route path="/vacancies" element={<VacanciesPage />} />
              <Route path="/purpose-programme" element={<PurposeProgrammePage />} />
              <Route path="/discover-your-purpose" element={<DiscoverPurposePage />} />
              <Route path="/policies/:slug" element={<PolicyPage />} />
            </Route>
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/verify/:code" element={<VerifyPage />} />
            <Route path="/certificate/:code" element={<CertificatePage />} />
            <Route element={<AppLayout />}>
              <Route path="/messages" element={<MessagesPage />} />
              <Route path="/welcome" element={<WelcomePage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/campus" element={<CampusPage />} />
              <Route path="/campus/chapel" element={<ChapelPage />} />
              <Route path="/campus/chapel/study/:osis?/:chapter?/:verse?" element={<ChapelStudyPage />} />
              <Route path="/campus/games" element={<GameCentrePage />} />
              <Route path="/admissions" element={<AdmissionsPage />} />
              <Route path="/admissions/apply/:cohortId" element={<ApplyPage />} />
              <Route path="/learn" element={<LearnPage />} />
              <Route path="/learn/:courseId" element={<CoursePage />} />
              <Route path="/classes" element={<ClassesPage />} />
              <Route path="/classes/:sessionId" element={<ClassDetailPage />} />
              <Route path="/assessments" element={<AssessmentsPage />} />
              <Route path="/assessments/:attemptId" element={<AttemptPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/square" element={<SquarePage />} />
              <Route path="/rooms" element={<Navigate to="/square" replace />} />
              <Route path="/rooms/:roomId" element={<RoomPage />} />
              <Route path="/square/tribes/:tribeId" element={<TribePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/payments/callback" element={<PaymentCallbackPage />} />
              <Route path="/bowo" element={<BowoPage />} />
              <Route path="/bowo/teachings" element={<TeachingsPage />} />
              <Route path="/bowo/profile" element={<BowoProfilePage />} />
              <Route path="/blueprint" element={<BlueprintPage />} />
              <Route path="/results" element={<ResultsPage />} />
              <Route path="/progress" element={<ProgressPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </DefaultProviders>
  );
}
