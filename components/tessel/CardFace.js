import { ACCOUNT } from "./data";
import { Icon, LogoMark } from "./ui";

// The card drawn in CSS: the fallback for the 3D card (Card3D.js) when there's no WebGL or no
// GPU, and what shows while three.js loads. Front: the mosaic face and the logo; `reveal` shows
// the sample number (Stripe's public debit test number); `frozen` frosts it over.

export function TesselCard({ frozen = false, reveal = false }) {
  return (
    <div className={`tl-debit${frozen ? " is-frozen" : ""}`} aria-hidden="true">
      <span className="tl-debit-tiles"><i /><i /><i /><i /><i /></span>
      <span className="tl-debit-top"><LogoMark size={22} /><span>tessel</span></span>
      <span className="tl-debit-num">{reveal ? ACCOUNT.card.number : `•••• ${ACCOUNT.card.last4}`}</span>
      <span className="tl-debit-foot"><span>{ACCOUNT.holder}</span><span>{reveal ? ACCOUNT.card.expires : ACCOUNT.card.network}</span></span>
      <span className="tl-debit-frost"><Icon name="snow" size={28} /><span>Frozen</span></span>
    </div>
  );
}
