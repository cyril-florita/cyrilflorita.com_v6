import Home from "@/components/tessel/Home";
import { photoSet } from "@/components/tessel/photos";

export const metadata = { title: "Home · Tessel app" };

// On a phone the largest thing on the screen is the photo in the Housing tile, which is in the page's HTML
// (Home's frame): fetched along with the fonts, it's there when the tile is. `imageSizes` is the size the tile asks for.
export default function Page() {
  return (
    <>
      <link rel="preload" as="image" imageSrcSet={photoSet("housing")} imageSizes="300px" media="(max-width: 700px)" fetchPriority="high" />
      <Home />
    </>
  );
}
