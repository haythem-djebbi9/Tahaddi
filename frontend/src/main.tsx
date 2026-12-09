import React, { lazy, Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import { AuthProvider } from './auth';
import { CartProvider } from './cart';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicLayout } from './components/PublicLayout';

import Home from './pages/public/Home';
import Programs from './pages/public/Programs';
import ProgramIntelligence from './pages/public/ProgramIntelligence';
import ProgramReading from './pages/public/ProgramReading';
import ProgramBrain from './pages/public/ProgramBrain';
import Platform from './pages/public/Platform';
import StudentJourney from './pages/public/StudentJourney';
import ForParents from './pages/public/ForParents';
import ForTeachers from './pages/public/ForTeachers';
import FAQ from './pages/public/FAQ';
import Packages from './pages/public/Packages';
import Store from './pages/public/Store';
import Cart from './pages/public/Cart';
import TrackOrder from './pages/public/TrackOrder';
import TrackPage from './pages/public/TrackPage';
import BecomePartner from './pages/public/BecomePartner';
import Reviews from './pages/public/Reviews';
import Consultations from './pages/public/Consultations';
import Salons from './pages/public/Salons';
import Regions from './pages/public/Regions';
import About from './pages/public/About';
import Contact from './pages/public/Contact';
import Login from './pages/public/Login';
import Register from './pages/public/Register';

import Help from './pages/public/Help';
import ProgramDetail from './pages/public/ProgramDetail';
import { NotFound, ErrorBoundary } from './components/ErrorPages';
import { ScrollToTop } from './components/ScrollToTop';

// dashboards load on demand: the public site stays light
const PartnerDashboard = lazy(() => import('./pages/partner/PartnerDashboard'));
const PartnerGroup = lazy(() => import('./pages/partner/PartnerGroup'));
const AdminPartners = lazy(() => import('./pages/admin/AdminPartners'));
const AdminStats = lazy(() => import('./pages/admin/AdminStats'));
const AdminCommunity = lazy(() => import('./pages/admin/AdminCommunity'));
const AdminTests = lazy(() => import('./pages/admin/AdminTests'));
const StudentTest = lazy(() => import('./pages/student/StudentTest'));
const TeacherDashboard = lazy(() => import('./pages/teacher/TeacherDashboard'));
const CourseEditor = lazy(() => import('./pages/teacher/CourseEditor'));
const AdminStore = lazy(() => import('./pages/admin/AdminStore'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminPackages = lazy(() => import('./pages/admin/AdminPackages'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminPrograms = lazy(() => import('./pages/admin/AdminPrograms'));
const AdminGuide = lazy(() => import('./pages/admin/AdminGuide'));
const ParentDashboard = lazy(() => import('./pages/parent/ParentDashboard'));
const ChildOverview = lazy(() => import('./pages/parent/ChildOverview'));
const StudentHome = lazy(() => import('./pages/student/StudentHome'));
const StudentGames = lazy(() => import('./pages/student/StudentGames'));
const CoursePlayer = lazy(() => import('./pages/student/CoursePlayer'));
const LessonView = lazy(() => import('./pages/student/LessonView'));

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <CartProvider>
      {/* navigations run as transitions: the current screen stays visible while the next one loads */}
      <BrowserRouter future={{ v7_startTransition: true }}>
        <ErrorBoundary>
        <ScrollToTop />
        <Suspense fallback={<div className="min-h-screen grid place-items-center"><div className="animate-pulse text-brand-pink font-black text-2xl">تحميل…</div></div>}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/programs/intelligence" element={<ProgramIntelligence />} />
            <Route path="/programs/reading" element={<ProgramReading />} />
            <Route path="/programs/brain" element={<ProgramBrain />} />
            <Route path="/programs/development" element={<TrackPage track="DEVELOPMENT" />} />
            <Route path="/programs/foundation" element={<TrackPage track="FOUNDATION" />} />
            <Route path="/programs/education" element={<TrackPage track="EDUCATION" />} />
            <Route path="/programs/p/:slug" element={<ProgramDetail />} />
            <Route path="/partners" element={<BecomePartner />} />
            <Route path="/reviews" element={<Reviews />} />
            <Route path="/consultations" element={<Consultations />} />
            <Route path="/salons" element={<Salons />} />
            <Route path="/regions" element={<Regions />} />
            <Route path="/platform" element={<Platform />} />
            <Route path="/student-journey" element={<StudentJourney />} />
            <Route path="/for-parents" element={<ForParents />} />
            <Route path="/for-teachers" element={<ForTeachers />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/packages" element={<Packages />} />
            <Route path="/store" element={<Store />} />
            <Route path="/store/cart" element={<Cart />} />
            <Route path="/store/orders" element={<TrackOrder />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/help" element={<Help />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route element={<ProtectedRoute roles={['TEACHER', 'ADMIN']} />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
          </Route>

          <Route element={<ProtectedRoute roles={['TEACHER', 'ADMIN', 'PARTNER']} />}>
            <Route path="/teacher/courses/:id" element={<CourseEditor />} />
          </Route>

          <Route element={<ProtectedRoute roles={['PARTNER']} />}>
            <Route path="/partner" element={<PartnerDashboard />} />
            <Route path="/partner/groups/:id" element={<PartnerGroup />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/courses" element={<TeacherDashboard />} />
            <Route path="/admin/programs" element={<AdminPrograms />} />
            <Route path="/admin/guide" element={<AdminGuide />} />
            <Route path="/admin/store" element={<AdminStore />} />
            <Route path="/admin/packages" element={<AdminPackages />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
            <Route path="/admin/partners" element={<AdminPartners />} />
            <Route path="/admin/stats" element={<AdminStats />} />
            <Route path="/admin/community" element={<AdminCommunity />} />
            <Route path="/admin/tests" element={<AdminTests />} />
            <Route path="/admin/tests/:id" element={<AdminTests />} />
          </Route>

          <Route element={<ProtectedRoute roles={['PARENT', 'ADMIN']} />}>
            <Route path="/parent" element={<ParentDashboard />} />
            <Route path="/parent/children/:id" element={<ChildOverview />} />
          </Route>

          <Route element={<ProtectedRoute roles={['STUDENT']} />}>
            <Route path="/learn" element={<StudentHome />} />
            <Route path="/learn/games" element={<StudentGames />} />
            <Route path="/learn/tests/:id" element={<StudentTest />} />
            <Route path="/learn/courses/:id" element={<CoursePlayer />} />
            <Route path="/learn/lessons/:id" element={<LessonView />} />
          </Route>

        </Routes>
        </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  </React.StrictMode>
);
