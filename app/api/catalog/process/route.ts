import { NextResponse } from 'next/server';
import { EnrichedCatalogRow, RawCatalogRow, enrichCatalog, summariseCatalog } from '@/lib/catalog';

type CatalogRequest = {
  templateHeaders?: string[];
  rawData?: RawCatalogRow[];
};

export async function POST(request: Request) {
  const payload = (await request.json()) as CatalogRequest;

  if (!payload.rawData || !Array.isArray(payload.rawData)) {
    return NextResponse.json({ error: 'Raw data is required' }, { status: 400 });
  }

  const filteredRows = payload.rawData.filter(row =>
    Object.values(row).some(value => value !== null && value !== undefined && String(value).trim() !== '')
  );

  if (filteredRows.length === 0) {
    return NextResponse.json({ rows: [], summary: { total: 0, averagePrice: null, topCategories: [] } });
  }

  const rows: EnrichedCatalogRow[] = enrichCatalog(filteredRows);
  const summary = summariseCatalog(rows);

  return NextResponse.json({ rows, summary, templateHeaders: payload.templateHeaders ?? [] });
}
