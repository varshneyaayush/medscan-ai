import { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Upload, Search, Camera, RefreshCw, AlertTriangle, X, Sparkles } from 'lucide-react';
import api from '../services/api';
import { useApp } from '../context/AppContext';
import { copy } from '../i18n/copy';
import Result from '../components/Result';

export default function Scan({ searchOnly = false }) {
  const { lang } = useApp();
  const t = copy[lang] || copy.en;

  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode = searchOnly || searchParams.get('mode') === 'search' ? 'search' : 'scan';

  const [mode, setMode] = useState(initialMode);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadingStep, setLoadingStep] = useState(1);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef(null);

  // Sync tab mode from query params
  useEffect(() => {
    if (searchParams.get('mode') === 'search') {
      setMode('search');
    }
  }, [searchParams]);

  // Clean up object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Animated loading step timer
  useEffect(() => {
    let interval;
    if (busy) {
      setLoadingStep(1);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev % 3) + 1);
      }, 1800);
    }
    return () => clearInterval(interval);
  }, [busy]);

  // Handle Mode Switch & Purge Previous State
  const handleSwitchMode = (newMode) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setMode(newMode);
    setFile(null);
    setPreviewUrl(null);
    setQuery('');
    setScanResult(null);
    setError('');
    if (newMode === 'search') {
      setSearchParams({ mode: 'search' });
    } else {
      setSearchParams({});
    }
  };

  const handleFileSelect = (selectedFile) => {
    if (!selectedFile) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
    if (!allowedTypes.includes(selectedFile.type)) {
      setError('Invalid file format. Please choose a PNG, JPG, JPEG, or WEBP photo.');
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('File size is too large. Please select an image under 10MB.');
      return;
    }

    // Purge previous state cleanly
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setError('');
    setScanResult(null);
    setFile(selectedFile);
    setPreviewUrl(URL.createObjectURL(selectedFile));
  };

  const handleClearImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setScanResult(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setScanResult(null); // Purge stale result before new request
    setBusy(true);

    try {
      if (mode === 'search') {
        if (!query.trim()) {
          throw new Error('Please enter a medicine name to search.');
        }
        const { data } = await api.get('/medicines/search', {
          params: { q: query.trim(), language: lang }
        });

        if (!data || !data.result) {
          throw new Error('Received unexpected empty result from search server.');
        }
        setScanResult({ result: data.result });
      } else {
        if (!file) {
          throw new Error('Please select or drop a medicine photo first.');
        }
        const formData = new FormData();
        formData.append('image', file);
        formData.append('language', lang);

        const { data } = await api.post('/medicines/scan', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });

        if (!data || !data.scan) {
          throw new Error('Received unexpected response format from scanner server.');
        }
        setScanResult(data.scan);
      }
    } catch (err) {
      console.error('[Submit Error]:', err);
      const msg = err.response?.data?.message || err.message || 'An error occurred during analysis.';
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const getLoadingText = () => {
    if (loadingStep === 1) return t.loadingStep1;
    if (loadingStep === 2) return t.loadingStep2;
    return t.loadingStep3;
  };

  return (
    <main className="container narrow">
      <div className="page-header">
        <div className="eyebrow-badge">
          {mode === 'scan' ? <Camera size={14} /> : <Search size={14} />}
          <span>{mode === 'scan' ? 'Multimodal Image Scanner' : 'Medicine Name Search'}</span>
        </div>
        <h1>{mode === 'scan' ? t.scan : t.search}</h1>
        <p>
          {mode === 'scan'
            ? 'Upload a clear photo of your medicine box, bottle, strip, or package label.'
            : 'Type the brand or generic name of any medicine to view verified label information.'}
        </p>
      </div>

      {!searchOnly && (
        <div className="mode-tabs">
          <button
            type="button"
            className={`mode-tab ${mode === 'scan' ? 'active' : ''}`}
            onClick={() => handleSwitchMode('scan')}
          >
            <Camera size={16} />
            <span>{t.scan}</span>
          </button>
          <button
            type="button"
            className={`mode-tab ${mode === 'search' ? 'active' : ''}`}
            onClick={() => handleSwitchMode('search')}
          >
            <Search size={16} />
            <span>{t.search}</span>
          </button>
        </div>
      )}

      {mode === 'scan' ? (
        <form onSubmit={handleSubmit}>
          {!previewUrl ? (
            <div
              className={`upload-card ${isDragOver ? 'drag-over' : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept="image/png,image/jpeg,image/jpg,image/webp"
                onChange={(e) => handleFileSelect(e.target.files[0])}
              />
              <div className="upload-icon-wrap">
                <Upload size={32} />
              </div>
              <h3>{t.dropzoneTitle}</h3>
              <p>{t.dropzoneSub}</p>
              <button type="button" className="btn-secondary">
                <Camera size={16} />
                <span>{t.selectImage}</span>
              </button>
            </div>
          ) : (
            <div className="upload-card has-file">
              <div className="image-preview-container">
                <img src={previewUrl} alt="Medicine scan preview" className="preview-img" />

                {busy && (
                  <div className="scanning-overlay">
                    <div className="scanner-laser-beam" />
                    <div className="scanner-status-box">
                      <div className="spinner" />
                      <span>{getLoadingText()}</span>
                    </div>
                  </div>
                )}
              </div>

              {!busy && (
                <div className="preview-actions">
                  <button type="button" className="btn-secondary" onClick={handleClearImage}>
                    <X size={16} />
                    <span>{t.changeImage}</span>
                  </button>
                  <button type="submit" className="btn-primary">
                    <Sparkles size={16} />
                    <span>{t.scanCTA}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleSubmit} className="search-form-card">
          <div className="search-input-wrap">
            <Search size={20} style={{ color: '#64748b' }} />
            <input
              type="text"
              autoFocus
              required
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setScanResult(null); // Clear stale result when user edits text
                setError('');
              }}
              placeholder={t.searchPlaceholder}
            />
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? (
                <>
                  <div className="spinner" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search size={16} />
                  <span>{t.searchCTA}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="alert-error" style={{ marginTop: '24px' }}>
          <AlertTriangle size={18} style={{ display: 'inline', marginRight: '8px' }} />
          <span>{error}</span>
        </div>
      )}

      {scanResult && (
        <>
          {(scanResult.result?.identification_confidence === 'uncertain' ||
            scanResult.result?.medicine_name === 'Uncertain Identification') && (
            <div className="alert-error" style={{ marginTop: '24px', backgroundColor: '#fff7ed', borderColor: '#fdba74', color: '#c2410c' }}>
              <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '4px' }}>
                ⚠️ {t.uncertainTitle}
              </div>
              <p style={{ fontSize: '14px' }}>{t.uncertainSub}</p>
              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn-secondary" onClick={handleClearImage}>
                  <RefreshCw size={14} />
                  <span>{t.retryCTA}</span>
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => handleSwitchMode('search')}
                >
                  <Search size={14} />
                  <span>{t.searchInstead}</span>
                </button>
              </div>
            </div>
          )}

          <Result scan={scanResult} onSave={(updated) => setScanResult(updated)} />
        </>
      )}
    </main>
  );
}
