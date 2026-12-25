// The photos sealed in the tiles, one per category: free Unsplash photos (downloaded through the
// API's download endpoint, as its guidelines ask), credited in the landing's footer. Black and white,
// since each takes its tile's color. Exported by scripts/tessel/tile_photos.mjs, which keeps the
// same order as this list: the 3D story finds a photo on its sheet by its place here. Server-safe.

const UTM = "?utm_source=cyrilflorita&utm_medium=referral";
export const UNSPLASH = `https://unsplash.com/${UTM}`;

const STOOD = "76% 25%";                                                       // up and to the right, clear of the words (AT in tile_photos.mjs)
export const PHOTOS = {
  housing: { by: "Danilo Rios", user: "danrop", pos: "58% 50%" },              // a sunlit living room
  groceries: { by: "Arianka Ibarra", user: "ariankamichelle" },                // cut lemons
  dining: { by: "Julian Wallner", user: "julianwallnerphotoworks" },           // a fork on a plate
  car: { by: "Oziel Gómez", user: "ozgomz", pos: STOOD },                      // a small car with luggage on its roof
  shopping: { by: "Sarah Dorweiler", user: "sarahdorweiler", pos: STOOD },     // folded jeans, a T-shirt, and a boot
  gas: { by: "Arnaldo Motta", user: "arnaldomotta", pos: STOOD },              // an old gas pump
  bills: { by: "Alessandro Bianchi", user: "ale_s_bianchi", pos: STOOD },      // a light bulb, as a negative
  fitness: { by: "Mohamed Khalid", user: "mo_khalid222", pos: STOOD },         // a dumbbell
  travel: { by: "Adrien Olichon", user: "adrienolichon", pos: "40% 50%" },     // a coast from an airplane window
};
export const PHOTO_SHEET = "/build/tessel/photos/story.webp";
export const photoCell = (id) => Object.keys(PHOTOS).indexOf(id);              // its place on that sheet; -1 without one
export const profile = (slot) => `https://unsplash.com/@${PHOTOS[slot].user}${UTM}`;

const src = (slot, w) => `/build/tessel/photos/${slot}-${w}.webp`;
export const photoSet = (slot) => `${src(slot, 600)} 600w, ${src(slot, 1200)} 1200w`;

// A tile's photo, under its words (.tl-tile-photo in tessel.css), w px wide. Decorative: the tile
// says what it is. `first`: the largest tile's, not held back behind everything else the page loads.
export function TilePhoto({ slot, w = 200, first = false }) {
  const p = PHOTOS[slot];
  return p ? <img className="tl-tile-photo" src={src(slot, 600)} srcSet={photoSet(slot)} sizes={`${w}px`}
    alt="" loading="lazy" decoding={first ? "auto" : "async"} fetchPriority={first ? "auto" : "low"} style={p.pos && { objectPosition: p.pos }} /> : null;
}
