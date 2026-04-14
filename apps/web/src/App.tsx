import { useState } from 'react';
import './App.css';

const apiBase = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

type CreateResponse = {
  short_code: string;
  short_url: string;
};

type CreatedItem = CreateResponse & {
  originalUrl: string;
  createdAt: number;
};

function normalizeCreateResponse(data: unknown): CreateResponse | null {
  if (typeof data !== 'object' || data === null) return null;
  const o = data as Record<string, unknown>;
  const short_code = o.short_code ?? o.shortCode;
  const short_url = o.short_url ?? o.shortUrl;
  if (typeof short_code !== 'string' || typeof short_url !== 'string') return null;
  if (!short_code.trim() || !short_url.trim()) return null;
  return { short_code, short_url };
}

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedItem | null>(null);
  const [copyState, setCopyState] = useState<'idle' | 'copied'>('idle');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const originalUrl = url.trim();
    setError(null);
    setCopyState('idle');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase.replace(/\/$/, '')}/links`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ original_url: originalUrl }),
      });
      const raw = await res.json().catch(() => ({}));

      if (!res.ok) {
        const data = raw as { message?: string | string[]; error?: string };
        const msg = Array.isArray(data.message)
          ? data.message.join(', ')
          : typeof data.message === 'string'
            ? data.message
            : typeof data.error === 'string'
              ? data.error
              : res.statusText;
        throw new Error(msg || `HTTP ${res.status}`);
      }

      const parsed = normalizeCreateResponse(raw);
      if (!parsed) {
        throw new Error('Unexpected response from server');
      }

      setCreated({
        ...parsed,
        originalUrl,
        createdAt: Date.now(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  async function copyShortUrl(shortUrl: string) {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2000);
    } catch {
      setError('Could not copy to clipboard');
    }
  }

  return (
    <div className="page">
      <header className="header">
        <h1 className="title">Short link</h1>
        <p className="subtitle">Paste a URL — get a short link that redirects.</p>
      </header>

      <form className="card" onSubmit={handleSubmit}>
        <label className="label" htmlFor="url">
          Original URL
        </label>
        <input
          id="url"
          className="input"
          type="url"
          name="url"
          placeholder="https://example.com/page"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          autoComplete="url"
          disabled={loading}
        />
        <button className="submit" type="submit" disabled={loading || !url.trim()}>
          {loading ? 'Creating…' : 'Generate short link'}
        </button>
      </form>

      {error && (
        <div className="banner banner-error" role="alert">
          {error}
        </div>
      )}

      {created && (
        <div className="card result result-success" key={created.createdAt}>
          <p className="result-badge">New short link</p>
          <p className="result-label">From</p>
          <p className="result-original" title={created.originalUrl}>
            {created.originalUrl}
          </p>
          <p className="result-label result-label-spaced">Short link</p>
          <div className="result-row">
            <a
              className="result-link"
              href={created.short_url}
              target="_blank"
              rel="noreferrer"
            >
              {created.short_url}
            </a>
            <button
              type="button"
              className="copy-btn"
              onClick={() => void copyShortUrl(created.short_url)}
            >
              {copyState === 'copied' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <p className="hint">
            Code <code>{created.short_code}</code> — opens in a new tab or redirects via{' '}
            <code>GET /{created.short_code}</code>.
          </p>
        </div>
      )}
    </div>
  );
}
