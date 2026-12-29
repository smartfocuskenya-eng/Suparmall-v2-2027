import Icon from './Icon';

const NODES = [
  ['Buyer pays', 'M-Pesa STK push', 'i-phone'],
  ['Escrow holds', 'Suparmall Trust', 'i-shield'],
  ['Provider fulfils', 'Deliver · serve · treat · build', 'i-truck'],
  ['Completed', 'Buyer confirms', 'i-check'],
  ['Released', 'minus commission', 'i-bank'],
  ['Wallet & withdraw', 'T+1 to M-Pesa', 'i-wallet'],
];

export default function MoneyFlow({ title = 'Where the money goes — every market, every time' }) {
  return (
    <div className="mfx">
      <h3>{title}</h3>
      <p className="mfx-sub">
        Buyer pays by M-Pesa into Suparmall escrow · Provider fulfils · Suparmall releases, minus
        commission, to the Provider wallet · withdraw to M-Pesa any time.
      </p>
      <div className="mf-row">
        {NODES.map(([label, sub, icon]) => (
          <div className="mf-node" key={label}>
            <div className="mf-dot"><Icon name={icon} /></div>
            <b>{label}</b>
            <span>{sub}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
