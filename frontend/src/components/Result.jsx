import { useState } from 'react';
import { 
  CheckCircle2, 
  Pill, 
  AlertTriangle, 
  ShieldAlert, 
  UserX, 
  Bookmark, 
  Sparkles, 
  Info,
  Check
} from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';
import { copy } from '../i18n/copy';

export default function Result({ scan, onSave }) {
  const { lang } = useApp();
  const t = copy[lang] || copy.en;

  const [saved, setSaved] = useState(scan?.isSaved || scan?.is_saved || false);
  const [saving, setSaving] = useState(false);

  if (!scan) return null;

  // Extract result payload defensively
  const r = scan.result || scan || {};
  
  const medName = r.medicine_name || r.name || scan.medicineName || 'Unidentified Medicine';
  const activeIngredient = r.active_ingredient || r.generic_name || r.genericName || '';
  const confidence = (r.identification_confidence || 'uncertain').toLowerCase();
  const disclaimer = r.disclaimer || t.disclaimer;

  // Sources array or string formatting
  const rawSources = r.sources || r.source || 'Verified Drug Intelligence';
  const sourcesText = Array.isArray(rawSources) ? rawSources.join(' + ') : String(rawSources);

  const notAvail = lang === 'hi'
    ? 'सत्यापित स्रोत से जानकारी उपलब्ध नहीं है।'
    : 'Information not available from verified source for this medicine.';

  // Helper function for defensive field rendering
  const formatValue = (val) => {
    if (!val) return notAvail;
    if (Array.isArray(val)) {
      const filtered = val.map(item => String(item).trim()).filter(Boolean);
      return filtered.length > 0 ? filtered.join('. ') : notAvail;
    }
    if (typeof val === 'object') {
      try { return JSON.stringify(val); } catch (e) { return notAvail; }
    }
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'null' || str.toLowerCase() === 'undefined') {
      return notAvail;
    }
    return str;
  };

  const handleToggleSave = async () => {
    if (!scan.id) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/medicines/${scan.id}/save`);
      setSaved(data.scan.isSaved);
      if (onSave) onSave(data.scan);
    } catch (err) {
      console.error('Failed to toggle save:', err);
    } finally {
      setSaving(false);
    }
  };

  const getConfidenceBadge = () => {
    if (confidence === 'high') {
      return <span className="confidence-badge high"><Check size={14} /> {t.confHigh}</span>;
    } else if (confidence === 'medium') {
      return <span className="confidence-badge medium"><Sparkles size={14} /> {t.confMedium}</span>;
    } else if (confidence === 'low') {
      return <span className="confidence-badge low"><AlertTriangle size={14} /> {t.confLow}</span>;
    }
    return <span className="confidence-badge uncertain"><ShieldAlert size={14} /> {t.confUncertain}</span>;
  };

  const cards = [
    { key: 'uses', label: t.uses, icon: CheckCircle2, pillClass: 'teal', value: r.uses },
    { key: 'dosage', label: t.dosage, icon: Pill, pillClass: 'blue', value: r.dosage_information || r.dosage },
    { key: 'side_effects', label: t.sideEffects, icon: AlertTriangle, pillClass: 'amber', value: r.side_effects || r.sideEffects },
    { key: 'warnings', label: t.warnings, icon: ShieldAlert, pillClass: 'rose', value: r.warnings },
    { key: 'interactions', label: t.interactions, icon: AlertTriangle, pillClass: 'violet', value: r.interactions },
    { key: 'who_should_avoid', label: t.whoShouldAvoid, icon: UserX, pillClass: 'rose', value: r.who_should_avoid }
  ];

  return (
    <section className="result-container">
      <div className="result-header">
        <div className="result-title-area">
          <h2>{medName}</h2>
          {activeIngredient && activeIngredient.toLowerCase() !== medName.toLowerCase() && (
            <p className="active-ingredient-text">
              <Pill size={15} style={{ color: '#2563eb' }} />
              <span>{t.activeIngredient}: <strong>{activeIngredient}</strong></span>
            </p>
          )}
          {getConfidenceBadge()}
        </div>

        {scan.id && (
          <button 
            type="button" 
            className={`save-btn ${saved ? 'is-saved' : ''}`}
            onClick={handleToggleSave}
            disabled={saving}
          >
            <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
            <span>{saved ? t.savedState : t.save}</span>
          </button>
        )}
      </div>

      <div className="info-cards-grid">
        {cards.map(({ key, label, icon: Icon, pillClass, value }) => (
          <article className="info-box" key={key}>
            <div className="info-box-header">
              <div className={`icon-pill ${pillClass}`}>
                <Icon size={18} />
              </div>
              <h3>{label}</h3>
            </div>
            <p>{formatValue(value)}</p>
          </article>
        ))}
      </div>

      <div className="source-tag">
        <Info size={15} style={{ color: '#64748b' }} />
        <span>{t.source}: <strong>{sourcesText}</strong></span>
      </div>

      <div className="disclaimer-box">
        <ShieldAlert size={20} style={{ flexShrink: 0, color: '#b45309' }} />
        <div>
          <strong>Medical Disclaimer:</strong>
          <p style={{ marginTop: '2px' }}>{disclaimer}</p>
        </div>
      </div>
    </section>
  );
}
