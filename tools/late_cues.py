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
def main():
    n = int(sys.argv[1]); a = ACT[n]; p = Path(__file__).resolve().parent.parent / f"02-videos/forbidden-late/act{n}_sound.json"; plan = json.loads(p.read_text("utf8")); drop = lambda c: any(c["sfx_type"].startswith(k) and x <= c["time_sec"] < y for k, x, y in a.get("skip", ()))
    auto = [c for c in plan["cues"] if c.get("auto") and not drop(c)]; near = {}                       # a running crowd: never more than one step in 70 ms
    for c in sorted(auto, key=lambda c: c.get("gain_db", -20), reverse=True):
        if c["sfx_type"].startswith("step_") and any(abs(c["time_sec"] - t) < 0.07 for t in near.setdefault("s", [])): continue
        near.setdefault("s", []).append(c["time_sec"]) if c["sfx_type"].startswith("step_") else None; near.setdefault("keep", []).append(c)
    cues = sorted(near.get("keep", []) + a["hand"], key=lambda c: c["time_sec"]); plan.pop("cues"); plan.update(bed={"seed": a.get("seed", 11)}, total=a["total"], drops=[{"t": t, "d": d} for t, d in a["drops"]], rooms=[dict(t0=x, t1=y, kind=k) for x, y, k in a["rooms"]], **({"shades": a["shades"]} if a.get("shades") else {}))
    p.write_text(json.dumps(plan)[:-1] + ',"cues":[\n' + ",\n".join(json.dumps(c) for c in cues) + "\n]}\n", "utf8", newline="\n"); print(len(cues), "cues,", len(a["hand"]), "by hand")
if __name__ == "__main__": main()
