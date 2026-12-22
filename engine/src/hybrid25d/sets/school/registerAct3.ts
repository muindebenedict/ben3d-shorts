// registers the Act 3 sets with the Stage (import once from the episode root)
import { registerSet } from "../../registry";
import { makeGymFair, FAIR } from "./Act3Sets";
registerSet("gym_fair", { make: () => makeGymFair(false), center: FAIR.center, bounds: 18, interior: true, haze: [26, 90], light: 1 });
registerSet("gym_fair_ramp", { make: () => makeGymFair(false), center: FAIR.center, bounds: 18, interior: true, haze: [26, 90], light: 1, slope: FAIR.ramp.slope }); // shots on the stage ramp
registerSet("gym_aisle", { make: () => makeGymFair(true), center: FAIR.center, bounds: 18, interior: true, haze: [26, 90], light: 1 });  // glide shots between the two display rows
