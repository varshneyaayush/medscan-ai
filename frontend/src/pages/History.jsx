import { useEffect, useState } from 'react';
import { Clock, Bookmark, AlertCircle, RefreshCw } from 'lucide-react';
import api from '../services/api';
import Result from '../components/Result';
import { useApp } from '../context/AppContext';
import { copy } from '../i18n/copy';

export default function History({ saved = false }) {
  const { lang } = useApp();
  const t = copy[lang] || copy.en;

  const [scans, setScans] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/medicines/history', {
        params: { saved: saved ? 'true' : 'false' }
      });
      setScans(data.scans || []);
    } catch (err) {
      console.error('Failed to load history:', err);
      setError('Unable to load your scan timeline. Please try again.');
      setScans([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [saved]);

  const handleScanUpdate = (updatedScan) => {
    setScans((prev) =>
      prev
        .map((s) => (s.id === updatedScan.id ? updatedScan : s))
        .filter((s) => !saved || s.isSaved)
    );
  };

  return (
    <main className="container">
      <div className="page-header">
        <div className="eyebrow-badge">
          {saved ? <Bookmark size={14} /> : <Clock size={14} />}
          <span>{saved ? 'Bookmarked Medicines' : 'Personal Medical Timeline'}</span>
        </div>
        <h1>{saved ? t.savedTitle : t.historyTitle}</h1>
        <p>{saved ? t.savedSub : t.historySub}</p>
      </div>

      {loading ? (
        <div className="empty-state">
          <div className="spinner" style={{ borderColor: 'rgba(37, 99, 235, 0.3)', borderTopColor: '#2563eb', margin: '0 auto 12px', width: '28px', height: '28px' }} />
          <p>Loading your medical records...</p>
        </div>
      ) : error ? (
        <div className="alert-error">
          <AlertCircle size={18} style={{ display: 'inline', marginRight: '8px' }} />
          <span>{error}</span>
          <button type="button" className="btn-secondary" style={{ marginTop: '12px', display: 'block' }} onClick={fetchHistory}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : scans && scans.length > 0 ? (
        <div className="history-list">
          {scans.map((s) => (
            <Result key={s.id} scan={s} onSave={handleScanUpdate} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <div className="empty-icon">
            {saved ? <Bookmark size={28} /> : <Clock size={28} />}
          </div>
          <h3>{saved ? 'No saved medicines yet' : 'No scans recorded'}</h3>
          <p style={{ marginTop: '4px' }}>{saved ? t.emptySaved : t.emptyHistory}</p>
        </div>
      )}
    </main>
  );
}
