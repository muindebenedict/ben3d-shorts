// registers the five school-episode sets with the Stage (import once from the episode root)
import { registerSet } from "../../registry";
import { makeGymA, GYM } from "./GymA"; import { makeHallway, HALL } from "./Hallway"; import { makeSchoolStreet, StreetExtra, STREET, SLOPE as HILL } from "./SchoolStreet";
import { makeBedroom, BED } from "./Bedroom"; import { makeCutaways, CUT } from "./Cutaways";
export { GYM, HALL, STREET, BED, CUT }; export { streetY, SLOPE } from "./SchoolStreet";
registerSet("gym_a", { make: makeGymA, center: GYM.center, bounds: 18, interior: true, haze: [26, 90], light: 1 });
registerSet("hallway", { make: makeHallway, center: HALL.center, bounds: 20, interior: true, haze: [20, 70], light: 1 });
registerSet("school_street", { make: makeSchoolStreet, center: STREET.center, bounds: 40, haze: [16, 92], light: 1, slope: HILL, Extra: StreetExtra });
registerSet("bedroom", { make: makeBedroom, center: BED.center, bounds: 8, interior: true, haze: [20, 60], light: 1 });
registerSet("cutaway", { make: makeCutaways, center: CUT.center, bounds: 10, interior: true, haze: [20, 60], light: 1 });
