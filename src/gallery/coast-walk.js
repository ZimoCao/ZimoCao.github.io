// World Y is up. Blender's positive depth maps to negative Z.
const inside = (x,z,l,r,back,front) => x>=l && x<=r && z>=back && z<=front;
const clamp = (x,a,b) => Math.max(a,Math.min(x,b));

// Separate overlapping routes by elevation. Only accept reachable steps.
export function floorAt(x,z,previous) {
  const inBox = (...bounds) => inside(x,z,...bounds);
  const candidates = [];
  if (inBox(-4.4,3.62,-14.35,-1.24)
    && !inBox(.58,4.65,-14.7,-13.61)
    && !inBox(-4.7,-3.62,-4.72,-1)
    && !inBox(-2.66,.82,-14.7,-9)) candidates.push(0);

  // Side entrance, exterior return stair and its intermediate landing.
  if (inBox(-7.96,-4.3,-7.17,-5.38) || inBox(-7.96,-6.37,-10.4,-4.9)
    || inBox(-7.96,-5.27,-4.91,-3.76) || inBox(-6.4,-5.24,-3.82,-2.5)) candidates.push(0);
  if (inBox(-10,-6.4,-3.62,-2.5)) candidates.push((x+6.4)/1.8);
  if (inBox(-11.3,-9.99,-3.62,-2.3)) candidates.push(-2);
  if (inBox(-11.3,-10.2,-2.31,2.74)) candidates.push(-2-clamp((z+2.3)/1.92,0,2));

  // First flight goes inland, second returns towards the sea.
  if (inBox(-2.32,-1.18,-12.84,-8.99)) candidates.push(clamp((-z-9)/1.92,0,2));
  if (inBox(-2.32,.44,-14.2,-12.83)) candidates.push(2);
  if (inBox(-.68,.44,-12.84,-8.99)) candidates.push(2+clamp((z+12.84)/1.92,0,2));
  const opening = inBox(-2.67,.86,-14.62,-9);
  const furniture = inBox(-.56,4.65,-8.25,-7.57) || inBox(.94,3.1,-6.65,-5.69)
    || inBox(-2.17,-.98,-7.5,-6.24) || inBox(1.58,2.74,-4.13,-2.98);
  if (inBox(-2.45,4.45,-14.36,-2.51) && !opening && !furniture) candidates.push(4);
  if (inBox(-.82,.01,-2.55,-1.94) || inBox(-2.45,4.45,-2.02,-.36)) candidates.push(4);
  return candidates.find(h=>Math.abs(previous-h)<.23);
}
