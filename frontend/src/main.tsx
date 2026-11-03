import React from 'react';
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
import About from './pages/public/About';
import Contact from './pages/public/Contact';
import Login from './pages/public/Login';
import Register from './pages/public/Register';

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import CourseEditor from './pages/teacher/CourseEditor';
import AdminStore from './pages/admin/AdminStore';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminPackages from './pages/admin/AdminPackages';
import AdminOrders from './pages/admin/AdminOrders';

import ParentDashboard from './pages/parent/ParentDashboard';
import ChildOverview from './pages/parent/ChildOverview';

import StudentHome from './pages/student/StudentHome';
import StudentGames from './pages/student/StudentGames';
import CoursePlayer from './pages/student/CoursePlayer';
import LessonView from './pages/student/LessonView';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <CartProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/programs/intelligence" element={<ProgramIntelligence />} />
            <Route path="/programs/reading" element={<ProgramReading />} />
            <Route path="/programs/brain" element={<ProgramBrain />} />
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
          </Route>

          <Route element={<ProtectedRoute roles={['TEACHER', 'ADMIN']} />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/courses/:id" element={<CourseEditor />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/store" element={<AdminStore />} />
            <Route path="/admin/packages" element={<AdminPackages />} />
            <Route path="/admin/orders" element={<AdminOrders />} />
          </Route>

          <Route element={<ProtectedRoute roles={['PARENT', 'ADMIN']} />}>
            <Route path="/parent" element={<ParentDashboard />} />
            <Route path="/parent/children/:id" element={<ChildOverview />} />
          </Route>

          <Route element={<ProtectedRoute roles={['STUDENT']} />}>
            <Route path="/learn" element={<StudentHome />} />
            <Route path="/learn/games" element={<StudentGames />} />
            <Route path="/learn/courses/:id" element={<CoursePlayer />} />
            <Route path="/learn/lessons/:id" element={<LessonView />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  </React.StrictMode>
);
