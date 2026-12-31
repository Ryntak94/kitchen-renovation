// The preset viewpoints.
//
// A viewing DIRECTION has two degrees of freedom, not three: where the camera
// sits on a sphere around the object. The third rotation is roll, which only
// spins the picture and tells you nothing new about the part -- so these
// presets all keep the room's up direction up, and what varies is azimuth
// (around the vertical axis) and elevation (above or below the horizon).
//
// CORNERS are the eight octant views: four corners seen from above, the same
// four from below. That is the set that shows every one of a part's six faces
// at least twice and every edge at least once.
//
// FACES are the six square-on views. They read as elevations rather than as
// solids, and they are where you check a dimension.

const corner = (label, azimuth, elevation, hint) => ({ label, azimuth, elevation, hint });

export const CORNERS = [
  corner('Front left, above', -35, 25, 'FLA'),
  corner('Front right, above', 35, 25, 'FRA'),
  corner('Rear right, above', 145, 25, 'RRA'),
  corner('Rear left, above', -145, 25, 'RLA'),
  corner('Front left, below', -35, -25, 'FLB'),
  corner('Front right, below', 35, -25, 'FRB'),
  corner('Rear right, below', 145, -25, 'RRB'),
  corner('Rear left, below', -145, -25, 'RLB'),
];

export const FACES = [
  corner('Front', 0, 0, 'F'),
  corner('Rear', 180, 0, 'K'),
  corner('Left', -90, 0, 'L'),
  corner('Right', 90, 0, 'R'),
  corner('Top', 0, 89.9, 'T'),
  corner('Bottom', 0, -89.9, 'U'),
];
