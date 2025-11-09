'use client';

import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { EnrichedCatalogRow, RawCatalogRow, summariseCatalog } from '@/lib/catalog';

type CatalogAutomationProps = {
  onQueueStatusChange?: (queued: boolean) => void;
};

type UploadState = 'idle' | 'processing' | 'ready' | 'error';

export const CatalogAutomation = ({ onQueueStatusChange }: CatalogAutomationProps) => {
  const [templateHeaders, setTemplateHeaders] = useState<string[]>([]);
  const [rawData, setRawData] = useState<RawCatalogRow[]>([]);
  const [enriched, setEnriched] = useState<EnrichedCatalogRow[]>([]);
  const [status, setStatus] = useState<UploadState>('idle');
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => summariseCatalog(enriched), [enriched]);

  const handleTemplateUpload = (file: File) => {
    setStatus('processing');
    Papa.parse<string[]>(file, {
      skipEmptyLines: true,
      complete: result => {
        const headers = result.data[0];
        if (Array.isArray(headers)) {
          setTemplateHeaders(headers);
          setStatus('ready');
        } else {
          setError('Unable to read template headers');
          setStatus('error');
        }
      },
      error: err => {
        setError(err.message);
        setStatus('error');
      }
    });
  };

  const handleRawUpload = (file: File) => {
    setStatus('processing');
    Papa.parse<RawCatalogRow>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: header => header.trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
      complete: result => {
        setRawData(result.data.filter(row => Object.values(row).some(Boolean)));
        setStatus('ready');
        onQueueStatusChange?.(true);
      },
      error: err => {
        setError(err.message);
        setStatus('error');
      }
    });
  };

  const handleGenerate = async () => {
    setStatus('processing');
    setError(null);
    try {
      const response = await fetch('/api/catalog/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateHeaders, rawData })
      });
      if (!response.ok) {
        throw new Error('Failed to generate catalog');
      }
      const { rows } = (await response.json()) as { rows: EnrichedCatalogRow[] };
      setEnriched(rows);
      setStatus('ready');
      onQueueStatusChange?.(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unexpected error');
      setStatus('error');
    }
  };

  const handleDownload = () => {
    const csv = Papa.unparse(
      enriched.flatMap(row =>
        row.marketplaces.map(listing => ({
          SKU: row.sku,
          Title: listing.listingTitle,
          Marketplace: listing.marketplace,
          Brand: row.brand,
          Category: row.categoryPath,
          MRP: row.mrp ?? '',
          Price: row.sellingPrice ?? '',
          USP: row.usp,
          Bullet_Points: listing.bulletPoints.join(' | '),
          Description: listing.description,
          SEO_Keywords: listing.seoKeywords.join(', '),
          Compliance_Notes: listing.complianceNotes.join(' | ')
        }))
      )
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'jarvis-catalog-output.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="card space-y-5">
      <header className="flex flex-col gap-2">
        <p className="badge">Catalog Automation</p>
        <h2 className="section-title text-2xl text-primary-100">Omnichannel Listing Builder</h2>
        <p className="text-sm text-slate-400">
          Upload your marketplace template and raw performance data. Jarvis enriches titles, bullets, and SEO for Amazon, Flipkart, Meesho, and Myntra automatically.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="glass-panel flex flex-col gap-2 rounded-2xl border border-primary-500/30 bg-primary-500/5 p-4 text-sm">
          <span className="uppercase text-xs tracking-wide text-primary-300">Template Sheet</span>
          <input
            type="file"
            className="input bg-transparent file:mr-4 file:rounded-full file:border-0 file:bg-primary-500 file:px-4 file:py-2 file:text-sm file:font-semibold"
            accept=".csv"
            onChange={event => {
              const file = event.target.files?.[0];
              if (file) handleTemplateUpload(file);
            }}
          />
          {templateHeaders.length > 0 && (
            <span className="text-xs text-slate-400">
              {templateHeaders.length} columns mapped
            </span>
          )}
        </label>

        <label className="glass-panel flex flex-col gap-2 rounded-2xl border border-primary-500/30 bg-primary-500/5 p-4 text-sm">
          <span className="uppercase text-xs tracking-wide text-primary-300">Raw Catalog Data</span>
          <input
            type="file"
            className="input bg-transparent file:mr-4 file:rounded-full file:border-0 file:bg-primary-500 file:px-4 file:py-2 file:text-sm file:font-semibold"
            accept=".csv"
            onChange={event => {
              const file = event.target.files?.[0];
              if (file) handleRawUpload(file);
            }}
          />
          {rawData.length > 0 && (
            <span className="text-xs text-slate-400">{rawData.length} rows ready</span>
          )}
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="button"
          onClick={handleGenerate}
          disabled={rawData.length === 0 || status === 'processing'}
        >
          {status === 'processing' ? 'Generating…' : 'Generate Catalog Sheets'}
        </button>
        <button
          type="button"
          className="button bg-emerald-500 hover:bg-emerald-400"
          onClick={handleDownload}
          disabled={enriched.length === 0}
        >
          Download CSV Output
        </button>
        {status === 'ready' && enriched.length > 0 && (
          <span className="text-xs text-emerald-300">
            {enriched.length} products enriched across marketplaces.
          </span>
        )}
        {status === 'processing' && <span className="text-xs text-primary-200">Working…</span>}
        {error && <span className="text-xs text-rose-400">{error}</span>}
      </div>

      {enriched.length > 0 && (
        <div className="space-y-3">
          <div className="glass-panel flex flex-wrap items-center gap-4 rounded-2xl bg-emerald-500/5 p-4 text-sm text-emerald-200">
            <span>Total listings: {summary.total}</span>
            {summary.averagePrice && <span>Avg price: ₹{summary.averagePrice}</span>}
            <span>Top categories: {summary.topCategories.join(', ')}</span>
          </div>
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Marketplace</th>
                  <th>Title</th>
                  <th>USP</th>
                  <th>Bullets</th>
                </tr>
              </thead>
              <tbody>
                {enriched.flatMap(row =>
                  row.marketplaces.map(listing => (
                    <tr key={`${row.sku}-${listing.marketplace}`}>
                      <td className="font-mono text-xs text-slate-400">{row.sku}</td>
                      <td className="uppercase text-xs text-primary-300">{listing.marketplace}</td>
                      <td className="text-sm text-slate-200">{listing.listingTitle}</td>
                      <td className="text-xs text-slate-400">{row.usp}</td>
                      <td className="text-xs text-slate-400">{listing.bulletPoints.join(' • ')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
