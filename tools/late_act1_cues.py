"""Hand-placed sounds of Act 1 ("Forbidden to be late"), written into 02-videos/forbidden-late/act1_sound.json next to the automatic ones. Run it after h25-sound-plan.mjs.
usage: py tools/late_act1_cues.py        (times = seconds on the voice; the picture hits them on the same frame)"""
import json
from pathlib import Path
P = Path(__file__).resolve().parent.parent / "02-videos/forbidden-late/act1_sound.json"; plan = json.loads(P.read_text("utf8"))
C = lambda t, k, g=None, **o: dict(time_sec=t, sfx_type=k, **({"gain_db": g} if g is not None else {}), **o)
hand = [
    # the bed rocks a little before anyone knows why
    *[C(t, "seat_creak", g) for t, g in ((0.95, -31), (2.35, -30), (3.75, -29), (5.1, -28), (8.95, -29), (11.1, -28))], C(0.6, "cloth", -27), C(1.75, "cloth", -25), C(4.25, "cloth", -23), C(7.1, "swell", -23, dur=0.5), C(7.36, "air_soft", -22), C(10.02, "air_soft", -27), C(11.72, "pop_soft", -26),
    # the bed lands
    C(14.52, "thud_soft", -11), C(14.56, "body_fall", -16), C(14.66, "seat_creak", -22), C(14.86, "seat_creak", -28), *[C(t, "breath_in", g, pan=q) for t, g, q in ((15.15, -24, -0.35), (15.42, -27, 0.35), (15.85, -25, -0.35), (16.1, -28, 0.35))], C(17.07, "pop_soft", -25),
    C(20.62, "cloth", -26, pan=0.1), C(20.86, "hand_soft", -28), *[C(t, "cloth", g, pan=0.1) for t, g in ((21.2, -29), (21.65, -30), (22.5, -30), (23.58, -28))], # the book opens, pages turn
    C(23.74, "pop_soft", -25), C(25.62, "cloth", -21), C(25.95, "cloth", -24), C(26.2, "seat_creak", -30),
    # the city runs on a clock
    *[C(t, "tick_soft", -26) for t in (27.4, 28.4, 29.4, 30.4, 31.4)], C(32.05, "air_soft", -25), *[C(t, "tick_soft", g) for t, g in ((34.0, -24), (34.33, -23), (34.66, -22))], C(34.93, "thud_soft", -18),
    C(36.67, "hand_soft", -16, pan=-0.2), C(36.71, "pat", -17, pan=0.2), C(36.98, "cloth", -22), C(41.15, "thud_soft", -20), C(42.5, "seat_creak", -26), C(43.35, "seat_creak", -28),
    # window, bathtub, bus
    C(46.6, "cloth", -27), C(47.6, "air_soft", -24), C(48.2, "slosh", -27, dur=0.8), C(49.2, "slosh", -28, dur=0.8), C(50.41, "thud_soft", -13), C(50.45, "slosh", -19, dur=1.0), C(52.27, "air_soft", -23), C(56.3, "seat_creak", -29), C(56.9, "slosh", -27, dur=0.9),
    # wedding
    C(59.45, "thud_soft", -16), C(59.5, "seat_creak", -24), C(60.94, "air_soft", -22), C(62.3, "hand_soft", -25), C(65.22, "hand_soft", -25), C(69.88, "tick_soft", -17), C(69.93, "pop_soft", -24),
    # the lock
    C(72.9, "scuff", -28), C(73.85, "tick_soft", -20), C(74.05, "door_soft", -24), C(74.3, "door_soft", -26), C(79.0, "air_soft", -26),
    # Nora: one kick, two kicks, eleven years
    C(79.86, "pop_soft", -27), C(80.86, "air_soft", -26), C(83.6, "pop_soft", -26), C(85.3, "thud_soft", -10), C(85.3, "door_soft", -13), C(86.54, "thud_soft", -12), C(86.55, "door_soft", -16), C(86.66, "cloth", -23), C(88.42, "thud_soft", -11), C(88.42, "door_soft", -14), C(88.92, "thud_soft", -9), C(88.93, "door_soft", -13), C(91.92, "door_soft", -20), C(95.0, "cloth", -27), C(96.76, "pop_soft", -27), C(97.62, "pop_soft", -28),
    # asleep, all the way; and the long way home
    C(99.35, "breath_in", -28), C(100.55, "breath_in", -29), C(101.5, "seat_creak", -29), C(102.6, "seat_creak", -30),
    C(103.32, "drag", -22, dur=1.75), C(105.05, "drag", -20, dur=2.6), C(106.5, "seat_creak", -28), C(109.8, "drag", -22, dur=2.1),
]
plan["cues"] = sorted([c for c in plan["cues"] if c.get("auto")] + hand, key=lambda c: c["time_sec"])
plan["bed"] = {"seed": 11}; plan["total"] = 112.0
# the silence right before the three punchlines: "You were touching a bed." / "Photos from the left." / "It's still locked."
plan["drops"] = [{"t": 44.08, "d": 0.42}, {"t": 68.36, "d": 0.38}, {"t": 74.98, "d": 0.44}]
# the air of each place, hardly heard, on its own stem (asked for in the Act 1 brief). The class murmurs half a second before it is seen
plan["rooms"] = [dict(t0=a, t1=b, kind=k) for a, b, k in ((0, 6.7, "home"), (6.7, 27.13, "class"), (27.13, 40.83, "street"), (40.83, 42.37, "home"), (42.37, 44.4, "street"), (44.4, 47.6, "class"), (47.6, 57.83, "bus"), (57.83, 70.23, "garden"), (70.23, 76.87, "night"), (76.87, 79.73, "class"), (79.73, 101.0, "home"), (101.0, 112.0, "street"))]
cues = plan.pop("cues"); P.write_text(json.dumps(plan)[:-1] + ',"cues":[\n' + ",\n".join(json.dumps(c) for c in cues) + "\n]}\n", "utf8", newline="\n"); print(len(cues), "cues,", len(hand), "by hand")
