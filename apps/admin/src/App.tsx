import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/MainLayout';
import AdminListeningCMS from './pages/AdminListeningCMS';

export default function App() {
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);

  return (
    <MainLayout isFocusMode={isFocusMode} setIsFocusMode={setIsFocusMode}>
      <Routes>
        <Route path="/listening" element={<AdminListeningCMS />} />
        {/* Redirect default route to /listening */}
        <Route path="*" element={<Navigate to="/listening" replace />} />
      </Routes>
    </MainLayout>
  );
}
