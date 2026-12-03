import { Link } from 'react-router-dom';
import { Camera, Search, ShieldCheck, Sparkles, Pill, Activity, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { copy } from '../i18n/copy';

export default function Home() {
  const { lang } = useApp();
  const t = copy[lang] || copy.en;

  return (
    <main className="container">
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow-badge">
            <Sparkles size={14} />
            <span>AI-Powered Multimodal Vision</span>
          </div>
          <h1>{t.heroTitle}</h1>
          <p className="subtext">{t.heroSub}</p>

          <div className="hero-actions">
            <Link to="/scan" className="btn-primary">
              <Camera size={18} />
              <span>{t.startScan}</span>
            </Link>
            <Link to="/scan?mode=search" className="btn-secondary">
              <Search size={18} />
              <span>{t.searchByName}</span>
            </Link>
          </div>

          <div className="hero-disclaimer">
            <ShieldCheck size={18} style={{ color: '#16a34a', flexShrink: 0 }} />
            <span>{t.disclaimer}</span>
          </div>
        </div>

        <div className="hero-card-visual">
          <div className="visual-orb-wrap">
            <div className="visual-icon-circle">
              <Pill size={52} />
            </div>
            <h3 style={{ fontFamily: 'Manrope', fontSize: '20px', fontWeight: 800, color: '#0f172a' }}>
              MedScan AI Vision
            </h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>
              Multimodal Label Intelligence
            </p>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: '12px',
            borderTop: '1px solid #e2e8f0',
            paddingTop: '16px',
            fontSize: '13px',
            color: '#475569',
            fontWeight: 600
          }}>
            <span>✓ openFDA Grounding</span>
            <span>🇮🇳 English + हिन्दी</span>
            <span>✓ 100% Secure</span>
          </div>
        </div>
      </section>

      <section className="feature-cards-grid">
        <div className="feature-card">
          <div className="feature-card-icon">
            <Camera size={22} />
          </div>
          <h3>AI Multimodal Scanner</h3>
          <p>Upload any medicine packet, bottle, strip, or box photo for intelligent visual text recognition and drug verification.</p>
        </div>

        <div className="feature-card">
          <div className="feature-card-icon">
            <Activity size={22} />
          </div>
          <h3>Label Safety & Warnings</h3>
          <p>Instantly retrieve indications, side effects, drug interactions, contraindications, and general dosage guidance.</p>
        </div>

        <div className="feature-card">
          <div className="feature-card-icon">
            <Sparkles size={22} />
          </div>
          <h3>Bilingual Support</h3>
          <p>Switch smoothly between English and Hindi to read medical information in your preferred language clearly.</p>
        </div>
      </section>
    </main>
  );
}
