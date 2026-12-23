// The landing's photos: free Unsplash photos (downloaded through the API's download endpoint, as
// its guidelines ask), each credited to its photographer. Graded alike — a touch cooler, a little
// less saturated, blacks lifted toward navy — and exported at 600/900/1600w WebP to
// public/img/tessel/photos/<slot>-<w>.webp. Server-safe.

const UTM = "?utm_source=cyrilflorita&utm_medium=referral";
export const UNSPLASH = `https://unsplash.com/${UTM}`;

export const PHOTOS = {
  housing: { alt: "A sunlit living room with a tall window and plants", by: "Danilo Rios", user: "danrop", pos: "60% 50%" },
  groceries: { alt: "A basket of vegetables", by: "Jan Kraus", user: "jankraus", pos: "50% 50%" },
  dining: { alt: "Two hands holding street food", by: "Frederick Medina", user: "frederickjmedina", pos: "50% 45%" },
  transport: { alt: "People waiting on a train platform", by: "Joshua Newton", user: "joshuanewton", pos: "55% 50%" },
  shopping: { alt: "A black desk lamp beside a framed print", by: "swabdesign", user: "swabdesign_official", pos: "62% 55%" },
  subscriptions: { alt: "A woman in headphones with her eyes closed", by: "Jair Medina Nossa", user: "jmedinanossa", pos: "50% 30%" },
  bills: { alt: "An apartment building with its windows lit at night", by: "Patrick von der Wehd", user: "patrick_von_der_wehd", pos: "50% 50%" },
  travel: { alt: "A coastline seen from an airplane window", by: "Adrien Olichon", user: "adrienolichon", pos: "40% 55%" },
};

export const photoSrc = (slot, w) => `/img/tessel/photos/${slot}-${w}.webp`;
export const profile = (slot) => `https://unsplash.com/@${PHOTOS[slot].user}${UTM}`;

// One photo, cropped by its container (object-fit: cover around its focal point).
export function Photo({ slot, sizes = "(max-width: 960px) 92vw, 50vw", alt, className = "", eager = false }) {
  const p = PHOTOS[slot];
  return (
    <img className={`tl-photo ${className}`} src={photoSrc(slot, 900)} alt={alt ?? p.alt}
      srcSet={`${photoSrc(slot, 600)} 600w, ${photoSrc(slot, 900)} 900w, ${photoSrc(slot, 1600)} 1600w`} sizes={sizes}
      loading={eager ? "eager" : "lazy"} decoding="async" style={{ objectPosition: p.pos }} />
  );
}
