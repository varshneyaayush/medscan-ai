import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Cross, Camera, Clock, Bookmark, Languages, LogOut, LogIn } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { copy } from '../i18n/copy';

export default function Header() {
  const { user, logout, lang, toggleLang } = useApp();
  const t = copy[lang] || copy.en;
  const location = useLocation();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="site-header">
      <Link to="/" className="brand-link">
        <div className="brand-icon">
          <Cross size={22} />
        </div>
        <span>{t.brand}</span>
      </Link>

      <nav className="nav-menu">
        <Link to="/scan" className={`nav-link ${isActive('/scan') ? 'active' : ''}`}>
          <Camera size={18} />
          <span>{t.scan}</span>
        </Link>

        {user && (
          <>
            <Link to="/history" className={`nav-link ${isActive('/history') ? 'active' : ''}`}>
              <Clock size={18} />
              <span>{t.history}</span>
            </Link>
            <Link to="/saved" className={`nav-link ${isActive('/saved') ? 'active' : ''}`}>
              <Bookmark size={18} />
              <span>{t.saved}</span>
            </Link>
          </>
        )}

        <button 
          type="button" 
          className="lang-btn" 
          onClick={toggleLang}
          aria-label="Switch Language"
        >
          <Languages size={16} />
          <span>{lang === 'en' ? 'हिन्दी' : 'EN'}</span>
        </button>

        {user ? (
          <button type="button" className="auth-btn secondary" onClick={handleSignOut}>
            <LogOut size={16} />
            <span>{t.signOut}</span>
          </button>
        ) : (
          <Link to="/login" className="auth-btn">
            <LogIn size={16} />
            <span>{t.signIn}</span>
          </Link>
        )}
      </nav>
    </header>
  );
}
