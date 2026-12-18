import { useEffect, useState } from 'react';
import { Search, CheckCircle2, MousePointerClick, ListOrdered, SearchX } from 'lucide-react';
import { api } from '../../lib/api';
import { PageHeader, StatCard, RowSkeleton } from '../../components/ui/Dashboard';
import { Table, Tr, Td } from '../../components/ui/DataTable';
import Alert from '../../components/ui/Alert';

const RANGES = [[7, '7 days'], [30, '30 days'], [90, '90 days'], [365, '1 year']];
const pct = v => (v == null ? '—' : `${v}%`);

/** Search performance metrics — evidence for FYP Objective iii (evaluate search performance). */
export default function AdminSearch() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null); setError('');
    api.get(`/api/admin/search-analytics?days=${days}`).then(setData).catch(err => setError(err.message));
  }, [days]);

  return (
    <div>
      <PageHeader eyebrow="Admin" title="Search analytics" subtitle="How well buyers find what they are looking for. Logged automatically from the Browse page."
        action={<div className="segmented" role="group" aria-label="Date range">
          {RANGES.map(([d, l]) => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>{l}</button>)}
        </div>} />
      {error && <Alert type="error" className="mb-4">{error}</Alert>}

      {!data ? <RowSkeleton rows={3} /> : (
        <>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
            <StatCard icon={Search} label="Searches and filtered browses" value={data.totalSearches} hint={`${data.keywordSearches} with keywords`} />
            <StatCard icon={CheckCircle2} label="Search success rate" value={pct(data.successRate)} hint="Returned at least one result" />
            <StatCard icon={MousePointerClick} label="Click-through rate" value={pct(data.clickThroughRate)} hint="A result was opened" />
            <StatCard icon={ListOrdered} label="Avg. position clicked" value={data.meanClickPosition ?? '—'} hint={`Avg. ${data.avgResults ?? '—'} results per search`} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <section>
              <h2 className="text-base font-semibold mb-3">Top search terms</h2>
              <Table head={['Search term', 'Searches', 'Avg. results']} minWidth={360} empty={data.topQueries.length === 0 && 'No keyword searches in this period.'}>
                {data.topQueries.map(q => <Tr key={q.query}><Td>{q.query}</Td><Td>{q.count}</Td><Td muted>{q.avgResults}</Td></Tr>)}
              </Table>
            </section>
            <section>
              <h2 className="text-base font-semibold mb-3 flex items-center gap-2"><SearchX size={17} /> Searches with no results</h2>
              <Table head={['Search term', 'Searches']} minWidth={300} empty={data.zeroResultQueries.length === 0 && 'Every search returned results.'}>
                {data.zeroResultQueries.map(q => <Tr key={q.query}><Td>{q.query}</Td><Td>{q.count}</Td></Tr>)}
              </Table>
              <p className="text-xs mt-2" style={{ color: 'var(--brown-mid)' }}>These show unmet demand. Sellers can see similar requests on the Wanted board.</p>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
