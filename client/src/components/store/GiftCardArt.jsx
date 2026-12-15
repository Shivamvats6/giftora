import { TYPE_LABEL } from '../../lib/format';

/** The signature visual: a credit-card proportioned gift card, used wherever a product has no photo. */
export default function GiftCardArt({ name, brand, type = 'gift-card', discount, className = '', large }) {
  const label = brand || name || 'GIFtora';
  return <div className={`st-gc st-gc-${type} ${large ? 'st-gc-lg' : ''} ${className}`} role="img" aria-label={`${name || label} card`}>
    <span className="st-gc-shine" />
    <span className="st-gc-ring" />
    <div className="st-gc-top"><b>{label}</b>{discount > 0 && <em>{discount}% off</em>}</div>
    <span className="st-gc-initial" aria-hidden="true">{label.trim()[0]}</span>
    <div className="st-gc-bottom"><span>{TYPE_LABEL[type] || 'Gift card'}</span><i /><i /><i /></div>
  </div>;
}
