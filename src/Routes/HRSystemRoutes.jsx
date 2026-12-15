// Routes/HRSystemRoutes.jsx

import { Route, Routes, Navigate } from "react-router-dom";
import { HRSystemLayout } from "../layout/HRSystemLayout";
import { useState } from "react";
import { SurveyManager } from "../pages/SurveyManager";
import { SurveyResultsPage } from "../pages/SurveyResultsPage";
import { Announcement } from "../pages/Announcement";
import { Departament } from "../pages/Departament";
import { Employee } from "../pages/Employee";
import { Position } from "../pages/Position";
import { Subdepartment } from "../pages/Subdepartment";
import { Question } from "../pages/Question";
import { TestManager } from "../pages/Test";
import { Answer } from "../pages/Answer";
import { TestSession } from "../pages/TestSession";
import OneTimeHistoryPage from "../pages/OneTimeHistoryPage";
import InternHistoryPage from "../pages/InternHistoryPage";
import AttemptHistoryPage from "../pages/AttemptHistoryPage";
import { EmployeeDashboard } from "../pages/EmployeeDashboard";
import { EmployeeSelector } from "../pages/EmployeeSelector";
import { VideoLesson } from "../pages/VideoLesson";
import { Documentation } from "../pages/Documentation";
import Login from "../pages/Login";
import Articles from "../pages/Articles";
import Chat from "../pages/Chat";
import ArticleDetail from "../pages/ArticleDetail";
import MyArticles from "../pages/MyArticles";
import { Dashboard } from "../pages/Dashboard";
import CourseCatalog from "../pages/CourseCatalog";
// ===== АКТИВНОСТЬ ПОЛЬЗОВАТЕЛЕЙ =====
import { Activity } from "../pages/Activity";
// ===== УВЕДОМЛЕНИЯ =====
import { Notifications } from "../pages/Notifications";
// ===== АУДИТ ИЗМЕНЕНИЙ =====
import { Audit } from "../pages/Audit";

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" replace />;
};

// Страница доступна только Admin / SuperAdmin
const AdminRoute = ({ children }) => {
  let roles = [];
  try {
    roles = JSON.parse(localStorage.getItem("roles") || "[]");
  } catch {
    roles = [];
  }
  const isAdmin = roles.includes("Admin") || roles.includes("SuperAdmin");
  return isAdmin ? children : <Navigate to="/" replace />;
};

export const HRSystemRoutes = () => {
  // ===== СОСТОЯНИЕ ДЛЯ ТЕСТА =====
  const [testData, setTestData] = useState(null);
  const [showTestSession, setShowTestSession] = useState(false);

  const handleStartTest = (data) => {
    setTestData(data);
    setShowTestSession(true);
  };

  const handleCloseTestSession = () => {
    setShowTestSession(false);
    setTestData(null);
  };

  // ===== ЕСЛИ ТЕСТ АКТИВЕН - ПОКАЗЫВАЕМ ЕГО ПОВЕРХ ВСЕГО =====
  if (showTestSession) {
    return <TestSession testData={testData} onClose={handleCloseTestSession} />;
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <PrivateRoute>
            <HRSystemLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="announcement" element={<Announcement />} />
        <Route path="reply" element={<Answer />} />
        <Route path="department" element={<Departament />} />
        <Route path="position" element={<Position />} />
        <Route path="employee" element={<Employee />} />
        <Route path="question" element={<Question />} />
        {/* ТЕСТЫ */}
        <Route
          path="test"
          element={<TestManager onStartTest={handleStartTest} />}
        />
        <Route path="test-taking" element={<TestSession />} />
        <Route path="subdepartment" element={<Subdepartment />} />
        <Route path="video-lessons" element={<VideoLesson />} />
        <Route path="documentation" element={<Documentation />} />
        <Route path="course-catalog" element={<CourseCatalog />} />

        {/* ===== ОПРОСЫ ===== */}
        <Route path="surveys" element={<SurveyManager />} />
        <Route path="survey-results" element={<SurveyResultsPage />} />
        <Route path="test-history" element={<OneTimeHistoryPage />} />
        <Route
          path="test-history/intern/:internId"
          element={<InternHistoryPage />}
        />
        <Route
          path="test-history/attempt/:attemptId"
          element={<AttemptHistoryPage />}
        />

        {/* ===== НОВОСТИ: читают все, управляют Admin / SuperAdmin ===== */}
        <Route path="article" element={<Articles />} />
        <Route path="article/:id" element={<ArticleDetail />} />

        {/* ===== МОИ СТАТЬИ (только Admin / SuperAdmin) ===== */}
        <Route
          path="my-articles"
          element={
            <AdminRoute>
              <MyArticles />
            </AdminRoute>
          }
        />
        {/* Чтение статьи внутри раздела «Мои статьи» (остаёмся в этом разделе) */}
        <Route
          path="my-articles/:id"
          element={
            <AdminRoute>
              <ArticleDetail />
            </AdminRoute>
          }
        />

        <Route path="chat" element={<Chat />} />

        {/* ===== АКТИВНОСТЬ ПОЛЬЗОВАТЕЛЕЙ (только админы) ===== */}
        <Route
          path="activity"
          element={
            <AdminRoute>
              <Activity />
            </AdminRoute>
          }
        />

        {/* ===== УВЕДОМЛЕНИЯ (только админы) ===== */}
        <Route
          path="notifications"
          element={
            <AdminRoute>
              <Notifications />
            </AdminRoute>
          }
        />

        {/* ===== АУДИТ ИЗМЕНЕНИЙ (только админы) ===== */}
        <Route
          path="audit"
          element={
            <AdminRoute>
              <Audit />
            </AdminRoute>
          }
        />
      </Route>

      {/* PUBLIC EXTRA */}
      <Route path="/select-employee" element={<EmployeeSelector />} />
      <Route path="/employee/:id/dashboard" element={<EmployeeDashboard />} />

      {/* fallback */}
      <Route path="*" element={<Navigate to="/login" />} />
    </Routes>
  );
};