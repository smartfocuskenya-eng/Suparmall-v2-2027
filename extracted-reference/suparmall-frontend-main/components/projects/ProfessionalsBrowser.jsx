'use client';

/* Wraps the professionals market browser so PROJECT & JOB postings published
   from the Provider Hub appear publicly alongside professional profiles.
   MarketplaceLanding is a server component — only a client component can read
   the browser-stored postings, so this wrapper merges them in. */
import MarketBrowser from '../MarketBrowser';
import Icon from '../Icon';
import { useApp } from '../AppProviders';
import { projToCard } from '@/lib/projects';

export default function ProfessionalsBrowser({ items, market, cats, catDefs, searchFields, filters, marketName, emptyText }) {
    const { projs } = useApp();
    const cards = (projs || [])
        .filter((p) => p.st === 'open')
        .map(projToCard)
        .filter(Boolean);

    return (
        <>
            <div className="notice" style={{ marginBottom: 18 }}>
                <span className="term-pill" style={{ marginRight: 8 }}><Icon name="i-build" /> Live tenders &amp; job briefs</span>
                <span className="small" style={{ color: '#3D4E58' }}>
          {cards.length} brief{cards.length === 1 ? '' : 's'} posted by owners who need professionals right now — bid with your price and programme, award is by competence.
        </span>
            </div>
            <MarketBrowser
                items={[...cards, ...items]}
                cats={cats}
                catDefs={catDefs}
                searchFields={searchFields}
                filters={filters}
                marketName={marketName}
                emptyText={emptyText}
            />
        </>
    );
}