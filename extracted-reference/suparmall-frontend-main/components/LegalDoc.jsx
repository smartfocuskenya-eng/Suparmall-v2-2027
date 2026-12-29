'use client';

import Link from 'next/link';
import Icon from './Icon';

export default function LegalDoc({ doc, other }) {
  return (
    <div className="wrap page-pad">
      <div className="crumbs">
        <Link href="/">Home</Link><span>›</span><span>{doc.title}</span>
      </div>

      <div className="spread" style={{ marginBottom: 20 }}>
        <div>
          <span className="eyebrow">Legal · version {doc.upd}</span>
          <h1 className="page-title">{doc.title}</h1>
          <p className="page-sub">{doc.sub}</p>
        </div>
        <div className="row-wrap">
          <Link className="btn btn-white btn-sm" href={other.href}>{other.label}</Link>
          <button className="btn btn-white btn-sm" onClick={() => window.print()}>Print</button>
        </div>
      </div>

      <div className="legal-layout">
        <nav className="legal-nav" aria-label="On this page">
          <b>On this page</b>
          {doc.secs.map((s, i) => (
            <a key={s.h} href={`#sec-${i + 1}`}>{i + 1}. {s.h}</a>
          ))}
        </nav>

        <article className="legal-doc">
          <div className="notice" style={{ marginBottom: 20 }}>
            <Icon name="i-shield" />
            <span><b>{doc.noteT}</b> {doc.note}</span>
          </div>

          {doc.secs.map((s, i) => (
            <section key={s.h} id={`sec-${i + 1}`} style={{ scrollMarginTop: 130 }}>
              <h3>{i + 1}. {s.h}</h3>
              {s.p ? <p>{s.p}</p> : null}
              {(s.cls || []).map((c, j) => (
                <div className="clause" key={j}>
                  <span className="n">{i + 1}.{j + 1}</span>
                  <span dangerouslySetInnerHTML={{ __html: c }} />
                </div>
              ))}
            </section>
          ))}

          <div className="divider" style={{ marginTop: 26 }} />
          <p className="small muted">
            Questions about this document? Write to <b>legal@suparmall.com</b> or call <b>+254 712 377 677</b>.
            Suparmall Kenya is the data controller for accounts created on this platform.
          </p>
          <div className="row-wrap" style={{ marginTop: 14 }}>
            <Link className="btn btn-or btn-sm" href="/signin">Create an account <Icon name="i-arrow" /></Link>
            <Link className="btn btn-white btn-sm" href={other.href}>Read the {other.label}</Link>
          </div>
        </article>
      </div>
    </div>
  );
}
