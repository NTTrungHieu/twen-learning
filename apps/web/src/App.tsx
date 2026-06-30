import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import MainLayout from './components/MainLayout';
import AddWordModal from './components/AddWordModal';

// Nhúng các Pages
import LearnPage from './pages/LearnPage';
import ReviewPage from './pages/ReviewPage';
import LibraryPage from './pages/LibraryPage';
import WritingPage from './pages/WritingPage';
import ListeningPage from './pages/ListeningPage';
import AuthPage from './pages/AuthPage';

const queryClient = new QueryClient();

function AppContent() {
  const qc = useQueryClient();
  const [isFocusMode, setIsFocusMode] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);

  return (
    <MainLayout
      isFocusMode={isFocusMode}
      setIsFocusMode={setIsFocusMode}
      searchTerm={searchTerm}
      onSearchChange={setSearchTerm}
      onAddWordClick={() => setIsAddModalOpen(true)}
    >


      {/* Tách phần Routing riêng */}
      <Routes>
        <Route path="/" element={<Navigate to="/learn" replace />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/library" element={<LibraryPage searchTerm={searchTerm} />} />
        <Route path="/writing" element={<WritingPage />} />
        <Route path="/listening" element={<ListeningPage />} />
      </Routes>

      {/* INTERACTIVE ADD WORD MODAL DIALOG */}
      <AddWordModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onWordAdded={() => {
          qc.invalidateQueries({ queryKey: ['dailyVocabReviews'] });
        }}
      />
    </MainLayout>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    const checkAuth = () => {
      const existingToken = localStorage.getItem('accessToken');
      if (existingToken) {
        setIsAuthenticated(true);
      }
    };
    checkAuth();
  }, []);

  const handleAuthSuccess = () => {
    setIsAuthenticated(true);
  };

  return (
    <QueryClientProvider client={queryClient}>
      {!isAuthenticated ? (
        <AuthPage onAuthSuccess={handleAuthSuccess} />
      ) : (
        <AppContent />
      )}
    </QueryClientProvider>
  );
}

export default App;
