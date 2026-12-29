import MessagesView from '@/components/chat/MessagesView';

export const metadata = {
  title: 'Messages',
  description: 'Direct chat between Suparmall users — visitors and verified providers, one record both sides can trust.',
};

export default async function MessagesPage({ searchParams }) {
  const sp = await searchParams;
  return (
    <div className="wrap" style={{ paddingTop: 22, paddingBottom: 46 }}>
      <div className="spread" style={{ marginBottom: 14 }}>
        <div>
          <h1 className="page-title" style={{ margin: 0, fontSize: 'clamp(24px,3vw,34px)' }}>Messages</h1>
          <p className="small muted" style={{ marginTop: 2 }}>
            Talk directly to the other party — questions answered in the open, every agreement kept on Suparmall.
          </p>
        </div>
        <span className="status-pill live">Encrypted in production · simulated here</span>
      </div>
      <MessagesView
        to={sp.to || null}
        listingId={sp.listing || null}
        viewingRef={sp.ref || null}
        intent={sp.intent || null}
        prefill={sp.text || null}
      />
    </div>
  );
}
