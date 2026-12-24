import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppShell from './components/AppShell';
import Chatbot from './components/Chatbot';
import CommandPalette from './components/CommandPalette';
import SyncEngine from './components/SyncEngine';
import TimerEngine from './components/TimerEngine';
import Toaster from './components/Toaster';
import Home from './Home';
import ProtectedRoute from './ProtectedRoute';

// Each page is its own chunk, so the landing page does not download the whole app
const Login = lazy(() => import('./Login'));
const Signup = lazy(() => import('./SignUp'));
const DomainSelection = lazy(() => import('./DomainSelection'));
const Dashboard = lazy(() => import('./Dashboard'));
const Hub = lazy(() => import('./Hub'));
const Progress = lazy(() => import('./Progress'));
const ShortNotes = lazy(() => import('./ShortNotes'));
const Lectures = lazy(() => import('./lectures'));
const Teachers = lazy(() => import('./teachers'));
const Questions = lazy(() => import('./Questions'));
const MistakeBook = lazy(() => import('./MistakeBook'));
const Flashcards = lazy(() => import('./Flashcards'));
const Chapters = lazy(() => import('./Chapters'));
const Formulas = lazy(() => import('./Formulas'));
const ToDoList = lazy(() => import('./ToDoList'));
const PomodoroPlanner = lazy(() => import('./PomodoroPlanner'));
const EisenhowerMatrix = lazy(() => import('./EisenhowerMatrix'));
const Settings = lazy(() => import('./Settings'));
const NotFound = lazy(() => import('./NotFound'));

const Loading = () => (
  <div className="min-h-[60vh] grid place-items-center">
    <span className="loading loading-spinner loading-lg text-primary" aria-label="Loading" />
  </div>
);

const App = () => (
  <BrowserRouter>
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/domain-selection" element={<ProtectedRoute><DomainSelection /></ProtectedRoute>} />

        <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
          <Route path="/dashboard" element={<Dashboard />} />
          {['/learn', '/practice', '/plan'].map((path) => <Route key={path} path={path} element={<Hub />} />)}
          <Route path="/progress" element={<Progress />} />
          <Route path="/short-notes" element={<ShortNotes />} />
          <Route path="/space/lectures" element={<Lectures />} />
          <Route path="/space/teachers" element={<Teachers />} />
          <Route path="/space/questions" element={<Questions />} />
          <Route path="/mistakes" element={<MistakeBook />} />
          <Route path="/flashcards" element={<Flashcards />} />
          <Route path="/chapters" element={<Chapters />} />
          <Route path="/formulas" element={<Formulas />} />
          <Route path="/todo" element={<ToDoList />} />
          <Route path="/pomodoro" element={<PomodoroPlanner />} />
          <Route path="/eisenhower" element={<EisenhowerMatrix />} />
          <Route path="/settings" element={<Settings />} />
        </Route>

        {/* Old addresses, so existing links and bookmarks keep working */}
        <Route path="/space" element={<Navigate to="/dashboard" replace />} />
        <Route path="/practise" element={<Navigate to="/practice" replace />} />
        <Route path="/personalized-learning" element={<Navigate to="/pomodoro" replace />} />
        {['/upload', '/video-input', '/loading', '/download'].map((path) => (
          <Route key={path} path={path} element={<Navigate to="/short-notes" replace />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    <Chatbot />
    <CommandPalette />
    <SyncEngine />
    <TimerEngine />
    <Toaster />
  </BrowserRouter>
);

export default App;
