import LoopClip from "./LoopClip";

// The picture beside the footer's call to action: the mark's four tiles, at first satin black on black, or by
// day as blue as the footer, turn over and show the mark, rest there, and turn on to where they began, over and
// over. The still underneath, set in landing3d.css, is the mark at rest. One of each per mode; CSS shows one.

const SRC = "/build/tessel/landing/band";

export default function TurnBand() {
  return [["dark", "-night"], ["light", ""]].map(([mode, end]) => (
    <div key={mode} className={`o3-turn is-${mode}`} aria-hidden="true">
      <LoopClip group="turn" src={`${SRC}${end}`} phone={`${SRC}-tall${end}`} poster />
    </div>
  ));
}
