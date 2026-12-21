// registers the Act 2 school sets with the Stage (import once from the episode root)
import { registerSet } from "../../registry";
import { makeClassroom, makeBWing, makeBWingBoth, makeGymRamp, makeCafeteria, CLASS, BW, RAMP, CAFE } from "./Act2Sets";
registerSet("classroom", { make: makeClassroom, center: CLASS.center, bounds: 12, interior: true, haze: [20, 70], light: 1 });
registerSet("bwing", { make: makeBWing, center: BW.center, bounds: 20, interior: true, haze: [20, 70], light: 1 });
registerSet("bwing_both", { make: makeBWingBoth, center: BW.center, bounds: 20, interior: true, haze: [20, 70], light: 1 });
registerSet("gym_ramp", { make: makeGymRamp, center: RAMP.center, bounds: 16, interior: true, haze: [20, 70], light: 1, slope: RAMP.slope }); // shots on the slope
registerSet("gym_doors", { make: makeGymRamp, center: RAMP.center, bounds: 16, interior: true, haze: [20, 70], light: 1 });                    // the same place, shots on the flat by the mat
registerSet("cafeteria", { make: makeCafeteria, center: CAFE.center, bounds: 13, interior: true, haze: [20, 70], light: 1 });
