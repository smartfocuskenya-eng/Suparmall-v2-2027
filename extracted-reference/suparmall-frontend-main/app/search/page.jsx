import { Suspense } from 'react';
import SearchView from '@/components/SearchView';

export const metadata = { title: 'Search' };

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="wrap page-pad"><p className="muted">Searching…</p></div>}>
      <SearchView />
    </Suspense>
  );
}
