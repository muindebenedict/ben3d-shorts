"""Hand-placed sounds of Acts 2 to 5 ("Forbidden to be late"), written into 02-videos/forbidden-late/act<n>_sound.json next to the automatic ones. Run it after h25-sound-plan.mjs. Act 1 has its own file.
usage: py tools/late_cues.py <act>        (times = seconds on the voice; the picture hits them on the same frame)
per act: hand cues, drops (the silence right before a punchline), rooms (the air of each place), shades (the one background a touch softer or warmer), skip (automatic cues to leave out: kind, from, to)"""
import json, sys
from pathlib import Path
C = lambda t, k, g=None, **o: dict(time_sec=t, sfx_type=k, **({"gain_db": g} if g is not None else {}), **o)
def many(k, *q, **o): return [C(t, k, g, **o) for t, g in q]
ACT = {}
ACT[2] = dict(total=112.2, drops=[(25.27, 0.40), (60.88, 0.41), (100.88, 0.41)],
    rooms=((0, 20.2, "home"), (20.2, 32.4, "class"), (32.4, 61.2, "home"), (61.2, 74.2, "class"), (74.2, 75.42, "street"), (75.42, 77.3, "class"), (77.3, 78.5, "night"), (78.5, 83.94, "street"), (83.94, 103.9, "class"), (103.9, 112.2, "street")),
    skip=(("impact_low", 0, 16), ("step_wood", 14.4, 15.2)),
    hand=[
    # the plan: three clocks
    C(0.72, "pop_soft", -26), C(2.32, "pop_soft", -26), *many("tick_soft", (2.55, -25), (2.85, -26), (3.15, -26)), C(3.55, "cloth", -28), *many("tick_soft", (3.8, -28), (4.3, -28)), C(4.7, "hand_soft", -26), C(6.0, "fridge_hum", -31, dur=1.8), C(6.7, "hand_soft", -25), C(9.3, "pop_soft", -30), C(9.95, "sip", -32, dur=0.3),
    # 7:00: three clocks, three voices
    *many("tick_soft", (10.62, -22), (10.95, -21), (11.28, -20)), C(11.62, "ring_a", -19, dur=0.42, pan=-0.2), C(12.06, "ring_b", -20, dur=0.5, pan=0.25), C(12.58, "ring_c", -17, dur=0.55), C(12.6, "fridge_hum", -28, dur=0.7), C(12.62, "seat_creak", -28), C(12.86, "seat_creak", -28),
    C(13.12, "ring_a", -21, dur=0.3, pan=-0.2), C(13.42, "hand_soft", -13), C(13.44, "pat", -17), C(14.4, "ring_b", -21, dur=0.7, pan=0.2), *many("step_wood", (14.5, -24), (14.78, -23)), C(15.12, "hand_soft", -13), C(15.14, "pat", -17), C(15.86, "ring_c", -20, dur=0.25), C(15.98, "fridge_open", -17), C(16.12, "ring_a", -24, dur=0.8, pan=0.15), C(17.0, "fridge_hum", -28, dur=2.0), C(17.3, "chime", -31),
    C(18.38, "crunch", -20), C(18.66, "crunch", -24), C(19.12, "tick_soft", -17), C(19.4, "swell", -23, dur=0.6),
    # the whole fridge
    C(21.05, "thud_soft", -9), C(21.08, "body_fall", -15), C(21.2, "fridge_open", -23), C(21.45, "seat_creak", -29), *many("breath_out", (21.7, -26), (23.2, -28)), C(23.6, "cloth", -28), C(25.7, "air_soft", -23), C(26.1, "seat_creak", -27), C(26.3, "fridge_hum", -30, dur=1.6), C(27.5, "cloth", -27), C(28.4, "fridge_hum", -33, dur=2.2), C(31.05, "pop_soft", -27), C(31.9, "crunch", -28),
    # Wednesday
    C(32.5, "pop_soft", -26), C(33.2, "pop_soft", -28), C(34.75, "cloth", -22), C(35.1, "cloth", -25), C(35.3, "seat_creak", -29), C(36.18, "pop_soft", -24), C(36.72, "air_soft", -28), C(36.86, "pop_soft", -24), C(37.28, "air_soft", -28), C(37.42, "pop_soft", -23), C(38.1, "cloth", -26), C(38.84, "ring_a", -27, dur=0.25, pan=-0.3), C(39.0, "cloth", -21), C(39.05, "seat_creak", -24), C(39.2, "air_soft", -22),
    C(44.0, "gurgle", -12, dur=0.95), C(44.75, "gurgle", -18, dur=0.5), C(45.55, "cloth", -27), *many("tick_soft", (46.35, -20), (46.68, -20), (47.01, -20), (47.34, -20), (47.67, -20), (48.0, -20)), C(48.26, "gurgle", -13, dur=0.8), C(48.76, "air_soft", -25), C(49.4, "air_soft", -20),
    # the bathroom door
    *many("knock_wood", (50.62, -14), (50.86, -15), (51.1, -14), pan=0.35), C(51.25, "breath_in", -27), C(52.35, "cloth", -27), C(53.4, "knock_wood", -22, pan=-0.1), C(56.95, "hand_soft", -28), C(57.3, "hand_soft", -28), C(58.0, "seat_creak", -31), C(60.35, "breath_in", -28),
    C(61.9, "air_soft", -22), C(62.1, "thud_soft", -8), C(62.12, "body_fall", -14), C(62.2, "slosh", -24, dur=0.6), C(63.6, "seat_creak", -31), C(66.5, "cloth", -26), C(67.0, "chime", -30), C(69.6, "seat_creak", -31),
    # Thursday
    C(70.12, "pop_soft", -26), C(70.6, "thud_soft", -14), C(70.68, "seat_creak", -25), C(71.05, "sip", -30, dur=0.35), C(73.02, "pop_soft", -23), C(74.35, "seat_creak", -23), C(74.4, "breath_in", -26), C(74.75, "cloth", -25), C(75.55, "sip", -26, dur=0.4), C(76.22, "pop_soft", -23), C(77.45, "tick_soft", -19), C(77.72, "door_soft", -22), C(79.22, "pop_soft", -24), C(81.2, "air_soft", -26),
    C(84.2, "cloth", -27), C(88.2, "cloth", -29), C(90.1, "seat_creak", -24), C(90.3, "breath_out", -25), C(92.3, "pop_soft", -27), C(92.7, "hand_soft", -25), C(93.0, "hand_soft", -26), C(99.95, "cloth", -28), C(102.62, "sip", -20, dur=0.55), C(103.3, "sip", -24, dur=0.35),
    # and you, watching this
    C(104.45, "pop_soft", -24), C(105.75, "cloth", -25), *many("pop_soft", (107.82, -26), (108.02, -26), (108.22, -27), (108.42, -27)), C(109.18, "air_soft", -25), *many("pop_soft", (109.42, -25), (109.82, -26), (110.36, -26), (111.22, -25)), C(110.3, "cloth", -29),
    ])
ACT[3] = dict(total=133.6, seed=11, drops=[(27.88, 0.40), (101.87, 0.39), (121.26, 0.40)],
    rooms=((0, 17.2, "home"), (17.2, 18.1, "street"), (18.1, 21.2, "garden"), (21.2, 30.9, "street"), (30.9, 35.5, "home"), (35.5, 36.85, "beach"), (36.85, 38.6, "home"), (38.6, 58.15, "beach"), (58.15, 59.9, "street"), (59.9, 64.45, "cinema"), (64.45, 66.15, "street"), (66.15, 71.15, "home"), (71.15, 81.65, "street"), (81.65, 84.3, "class"), (84.3, 87.1, "street"), (87.1, 90.5, "stadium"), (90.5, 95.4, "home"), (95.4, 104.9, "street"), (104.9, 112.1, "garden"), (112.1, 123.3, "home"), (123.3, 133.6, "night")),
    skip=(("impact_low", 0, 134),), shades=[dict(t0=125.5, t1=129.2, db=-0.8, warm=0.5)],
    hand=[
    # Saturday on the sofa
    C(0.25, "breath_in", -26), C(0.95, "cloth", -25), C(1.2, "seat_creak", -28), C(3.75, "cloth", -29), C(4.18, "crunch", -20), C(5.02, "pop_soft", -26), C(6.95, "crunch", -23), C(8.62, "chime", -24), C(8.72, "cloth", -28), C(10.75, "air_soft", -24), *many("heart", (10.8, -20), (11.35, -20)), C(12.0, "door_soft", -20), C(12.55, "cloth", -28),
    # up, out, through the city
    C(13.68, "seat_creak", -20), C(13.72, "breath_in", -25), C(13.8, "thud_soft", -20), C(13.85, "swell", -24, dur=0.9), C(15.35, "seat_creak", -27), C(16.12, "door_soft", -19), C(16.3, "air_soft", -25), C(17.3, "air_soft", -27), C(18.3, "seat_creak", -29), C(19.55, "air_soft", -28), C(21.25, "air_soft", -20, dur=1.3), C(21.7, "air_soft", -22, dur=1.0), C(22.25, "tick_soft", -26), C(23.5, "crunch", -20), C(25.65, "chime", -30), C(26.6, "seat_creak", -27), C(27.3, "cloth", -29),
    C(28.74, "chime", -20), C(28.76, "pop_soft", -20), C(29.1, "cloth", -27), C(29.7, "breath_out", -24), C(30.0, "chime", -26),
    # one umbrella for two o'clock
    C(31.85, "phone_tone", -28, dur=0.4), C(31.05, "seat_creak", -28), C(35.6, "wave", -24), C(37.72, "pop_soft", -29), C(38.65, "wave", -22, dur=2.4), C(40.98, "thud_soft", -11), C(41.0, "body_fall", -16), C(41.02, "land_sand", -14), C(41.1, "seat_creak", -24), C(41.4, "wave", -23, dur=2.6), C(42.45, "breath_out", -20), C(43.35, "breath_out", -22), C(44.4, "body_fall", -14), C(44.42, "land_sand", -14), C(44.9, "wave", -25, dur=2.4), C(45.05, "breath_out", -25), C(47.5, "wave", -26, dur=2.4), C(49.25, "seat_creak", -20), C(49.5, "cloth", -21), C(49.75, "thud_soft", -16), C(50.6, "wave", -27, dur=2.4),
    C(52.6, "slosh", -16, dur=1.0), C(53.2, "slosh", -22, dur=0.7), C(53.9, "sip", -25, dur=0.3), C(54.0, "wave", -25, dur=2.4), *many("breath_out", (55.05, -22), (55.35, -25), (55.7, -23)), C(56.45, "chime", -25), C(58.3, "seat_creak", -26), C(58.4, "breath_out", -26),
    # Sunday
    C(61.05, "thud_soft", -12), C(61.07, "body_fall", -17), C(61.15, "seat_creak", -24), C(62.0, "crunch", -24), C(63.0, "seat_creak", -29), C(63.6, "crunch", -28), *many("tick_soft", (66.95, -23), (67.65, -23), (68.25, -23)), C(68.9, "air_soft", -30), *many("tick_soft", (69.2, -27), (69.45, -28), (69.7, -28), (70.55, -26)), C(70.8, "cloth", -28),
    # Mrs. Lopez
    C(71.3, "sip", -26, dur=0.35), C(72.0, "pop_soft", -27), C(73.6, "air_soft", -20, dur=0.7), C(74.3, "seat_creak", -24), C(75.0, "pop_soft", -26), C(76.02, "breath_in", -26), C(78.3, "air_soft", -26), C(80.75, "pop_soft", -25), C(81.7, "seat_creak", -28), C(82.6, "cloth", -28), C(83.35, "air_soft", -24), C(83.7, "breath_out", -26),
    # the whole city
    C(84.4, "pop_soft", -27), C(85.1, "swell", -23, dur=1.2), *many("seat_creak", (85.4, -27), (86.2, -28)), *many("breath_out", (85.8, -27), (86.5, -28)), C(87.15, "crowd_roar", -21, dur=2.4), C(88.2, "slosh", -26, dur=0.7), C(89.1, "seat_creak", -25), C(89.4, "crowd_roar", -25, dur=1.1), C(90.6, "phone_tone", -30, dur=0.35), C(91.8, "air_soft", -26), C(92.3, "pop_soft", -26), C(93.5, "seat_creak", -24), C(94.3, "breath_out", -25), C(95.5, "breath_out", -30), C(96.3, "breath_in", -31), C(97.45, "seat_creak", -26), C(98.1, "breath_out", -27), C(98.75, "seat_creak", -24), C(99.5, "cloth", -28), *many("breath_out", (100.55, -22), (101.15, -24)), C(102.32, "pop_soft", -24), C(103.2, "swell", -21, dur=1.3), C(103.35, "pop_soft", -26),
    # the door in the park
    C(105.0, "pop_soft", -28), C(106.4, "breath_in", -26), C(107.05, "breath_out", -26), C(107.8, "seat_creak", -31), C(108.2, "breath_in", -28), C(109.2, "breath_out", -28), C(110.1, "air_soft", -26), C(111.0, "seat_creak", -31),
    # the piano
    C(112.2, "pop_soft", -28), C(112.4, "piano_bump", -20), C(113.2, "breath_out", -23), C(113.9, "seat_creak", -24), *many("pop_soft", (114.35, -27), (114.92, -26), (115.44, -25)), *many("piano_bump", (114.6, -23), (115.6, -22)), C(116.3, "breath_out", -24), C(117.0, "piano_bump", -25), C(117.45, "air_soft", -29), C(119.0, "piano_chord", -17), C(119.05, "thud_soft", -14), C(119.5, "breath_out", -21), C(120.1, "cloth", -28), C(120.9, "breath_out", -25), C(122.75, "piano_bump", -20),
    # a strange feeling
    C(123.4, "seat_creak", -29), C(124.05, "crunch", -23), C(125.95, "gurgle", -19, dur=0.7), C(126.6, "heart", -23), C(127.4, "heart", -24), C(128.5, "cloth", -29), C(129.3, "seat_creak", -28), C(130.5, "tick_soft", -20), C(131.6, "seat_creak", -22), C(131.65, "breath_in", -26), C(131.7, "cloth", -26), C(132.6, "swell", -25, dur=0.9),
    ])
def main():
    n = int(sys.argv[1]); a = ACT[n]; p = Path(__file__).resolve().parent.parent / f"02-videos/forbidden-late/act{n}_sound.json"; plan = json.loads(p.read_text("utf8")); drop = lambda c: any(c["sfx_type"].startswith(k) and x <= c["time_sec"] < y for k, x, y in a.get("skip", ()))
    auto = [c for c in plan["cues"] if c.get("auto") and not drop(c)]; near = {}                       # a running crowd: never more than one step in 70 ms
    for c in sorted(auto, key=lambda c: c.get("gain_db", -20), reverse=True):
        if c["sfx_type"].startswith("step_") and any(abs(c["time_sec"] - t) < 0.07 for t in near.setdefault("s", [])): continue
        near.setdefault("s", []).append(c["time_sec"]) if c["sfx_type"].startswith("step_") else None; near.setdefault("keep", []).append(c)
    cues = sorted(near.get("keep", []) + a["hand"], key=lambda c: c["time_sec"]); plan.pop("cues"); plan.update(bed={"seed": a.get("seed", 11)}, total=a["total"], drops=[{"t": t, "d": d} for t, d in a["drops"]], rooms=[dict(t0=x, t1=y, kind=k) for x, y, k in a["rooms"]], **({"shades": a["shades"]} if a.get("shades") else {}))
    p.write_text(json.dumps(plan)[:-1] + ',"cues":[\n' + ",\n".join(json.dumps(c) for c in cues) + "\n]}\n", "utf8", newline="\n"); print(len(cues), "cues,", len(a["hand"]), "by hand")
if __name__ == "__main__": main()
