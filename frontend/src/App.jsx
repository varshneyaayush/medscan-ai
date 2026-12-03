import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Scan from './pages/Scan';
import History from './pages/History';
import ErrorBoundary from './components/ErrorBoundary';
import { useApp } from './context/AppContext';

function Guard({ children }) {
  const { user } = useApp();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Header />
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Auth />} />
            <Route path="/register" element={<Auth register />} />
            <Route path="/scan" element={<Guard><Scan /></Guard>} />
            <Route path="/search" element={<Guard><Scan searchOnly /></Guard>} />
            <Route path="/history" element={<Guard><History /></Guard>} />
            <Route path="/saved" element={<Guard><History saved /></Guard>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ErrorBoundary>
        <footer className="site-footer">
          © 2026 MedScan AI — Designed & Coded by Aayush Varshney
        </footer>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
