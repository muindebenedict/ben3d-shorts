// registers the Act 4-5 gym with the Stage (import once from the episode root)
import { registerSet } from "../../registry";
import { makeGymFinale, FINALE } from "./Act4Sets";
for (const [name, open] of [["gym_finale", false], ["gym_finale_open", true], ["gym_finale_awards", false]] as const) registerSet(name, { make: () => makeGymFinale(open, name !== "gym_finale_awards"), center: FINALE.center, bounds: 18, interior: true, haze: [26, 90], light: 1 });
