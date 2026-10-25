import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import { AuthProvider } from './auth';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicLayout } from './components/PublicLayout';

import Home from './pages/public/Home';
import Programs from './pages/public/Programs';
import Store from './pages/public/Store';
import About from './pages/public/About';
import Contact from './pages/public/Contact';
import Login from './pages/public/Login';
import Register from './pages/public/Register';

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import CourseEditor from './pages/teacher/CourseEditor';

import ParentDashboard from './pages/parent/ParentDashboard';
import ChildOverview from './pages/parent/ChildOverview';

import StudentHome from './pages/student/StudentHome';
import CourseView from './pages/student/CourseView';
import LessonView from './pages/student/LessonView';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/store" element={<Store />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute roles={['TEACHER', 'ADMIN']} />}>
            <Route path="/teacher" element={<TeacherDashboard />} />
            <Route path="/teacher/courses/:id" element={<CourseEditor />} />
          </Route>

          <Route element={<ProtectedRoute roles={['PARENT', 'ADMIN']} />}>
            <Route path="/parent" element={<ParentDashboard />} />
            <Route path="/parent/children/:id" element={<ChildOverview />} />
          </Route>

          <Route element={<ProtectedRoute roles={['STUDENT']} />}>
            <Route path="/learn" element={<StudentHome />} />
            <Route path="/learn/courses/:id" element={<CourseView />} />
            <Route path="/learn/lessons/:id" element={<LessonView />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);
