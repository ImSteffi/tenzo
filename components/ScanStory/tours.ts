import type { Tour } from ".";

// The tour the front page's story is told in. The public repository ships no scan: bring your own.
//
// Put your own files under public/sample/ (they are git-ignored):
//   public/sample/plan.svg          the floor plan seen from above
//   public/sample/shot-1..4.webp    four of the photographs the scan was made from
//   public/scenes/sample*.mp4|webp  films recorded inside your tour (optional, the page falls back to the poster)
// and point NEXT_PUBLIC_DEMO_TOUR_URL at a viewer that opens it (by default /hero-viewer, which serves TENZO_SCENE_DIR).
//
// Poses are [x, y, z, heading, tilt] in the scan's own coordinates (metres, y up; degrees). The numbers below describe a
// simple 6 x 5 m room and are placeholders: replace them with the camera positions of your own scan.
export const SAMPLE_TOUR: Tour = {
  id: "sample",
  link: process.env.NEXT_PUBLIC_DEMO_TOUR_URL || "/hero-viewer",
  clip: "/scenes/sample.mp4",
  wide: "/scenes/samplewide.mp4",
  film: "/scenes/samplestory.mp4",
  poster: "/scenes/samplestory.webp",
  lens: 94, // how wide the phone saw, in degrees across
  plan: { src: "/sample/plan.svg", turn: 0, min: [-3, -2.5], max: [3, 2.5] },
  spots: [[-2, -1.5], [-1, -1.5], [0, -1.5], [1, -1.5], [2, -1.5], [2, 0], [2, 1.5], [0, 1.5], [-2, 1.5], [-2, 0], [0, 0]],
  shots: [
    { photo: "/sample/shot-1.webp", at: [-2, 1.45, -1.5, -45, -10] },
    { photo: "/sample/shot-2.webp", at: [2, 1.45, -1.5, 45, -8] },
    { photo: "/sample/shot-3.webp", at: [2, 1.45, 1.5, 135, -8] },
    { photo: "/sample/shot-4.webp", at: [-2, 1.45, 1.5, 225, -9] },
  ],
  // from the last shot back across the room to where the first photograph was taken
  walk: [[-1, 1.4, 1, 200, -9], [0, 1.4, 0, 180, -9], [-1, 1.4, -1, 160, -9], [-2, 1.42, -1.5, 135, -9]],
};
