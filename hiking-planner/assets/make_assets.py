#!/usr/bin/env python3
"""Generate the SVGs of the README (hero, stats, pipeline). Usage: python3 assets/make_assets.py"""
from kit import *  # noqa: F401,F403

T = 10.0


def pulse(i, n):
    return keyframes(f"p{i}", [(0, f"opacity:.35"), (i * 100 / n, "opacity:.35"), (i * 100 / n + 4, "opacity:1"), (100, "opacity:1")])


def hero():
    srcs = [("Open-Meteo", "hourly forecast at the summit"), ("Trail status", "closures, fire season"),
            ("Permit slots", "estimated: no public API"), ("OpenStreetMap", "parking, bars, water near start")]
    st, p = [], []
    p.append(text(40, 110, "Madeira Hiking Planner", 44, WHITE, weight=800))
    p.append(text(40, 148, "Live data where it exists, labelled estimates where it does not.", 17, PAPER))
    for i, (n, s) in enumerate(srcs):
        y = 190 + i * 92
        st.append(pulse(i, 7)); 
        p.append(f'<g style="animation:p{i} {T}s infinite">' + node(40, y, 330, 76, n, s) + "</g>")
        p.append(wire([(370, y + 38), (470, y + 38), (470, 330), (540, 330)], accent=(i == 2)))
    st.append(pulse(4, 7)); st.append(pulse(5, 7))
    p.append(f'<g style="animation:p4 {T}s infinite">' + node(540, 285, 260, 90, "Feasibility 0-100", ["blockers and what is", "not verified, listed"], "focal") + "</g>")
    p.append(wire([(800, 330), (880, 330)], accent=True))
    p.append(f'<g style="animation:p5 {T}s infinite">' + node(880, 285, 280, 90, "Claude itinerary", ["day by day, with tips", "and honest caveats"], "store") + "</g>")
    p.append(text(40, 590, "React 19 · Vite · Tailwind · Leaflet · Vercel functions · Claude API", 13, MUTED, mono=True))
    css = "".join(st) + REDUCED
    return figure(620, "WEEKEND PROJECT · HIKING IN MADEIRA", p, "Madeira Hiking Planner",
                  "Four live sources (weather, trail status, permit slots, nearby places) feed a feasibility score, which feeds an AI itinerary.", css)


def stats():
    H = 196
    cards = [(250, "8 trails", "curated, with permits data", "src/data/trails.ts", False), (330, "4 sources", "weather, status, permits, places", "each with a fallback", True),
             (300, "0-100", "feasibility score per trail and day", "blockers listed", False), (280, "2 screens", "explore and plan", "mobile first", False)]
    x, out = 0, []
    for w, big, lab, note, focal in cards:
        c = ACCENT if focal else INK
        out.append(f'<rect x="{x+0.5}" y="0.5" width="{w-1}" height="{H-1}" rx="8" fill="{PAPER2}" stroke="{PEACH}" stroke-width="1.5"/>'
                   f'<rect x="{x+20}" y="24" width="26" height="4" fill="{c}"/>'
                   + text(x + 20, 90, big, 40, c, weight=800) + text(x + 20, 130, lab, 15, INK) + text(x + 20, 162, note, 12, MUTED, mono=True))
        x += w + 12
    return svg(1200, H, "".join(out), "Numbers", "Eight trails, four data sources, a zero to one hundred score, two screens.")


def pipeline():
    p = [zone(20, 80, 760, 330, "BROWSER · src/engine"), zone(800, 80, 380, 330, "VERCEL FUNCTIONS · api/")]
    p += [node(40, 130, 220, 80, "Open-Meteo", ["called straight from", "the browser"]), node(40, 230, 220, 80, "OpenStreetMap", ["Overpass, 10 s timeout"]),
          node(40, 330, 220, 60, "Fallback", "mock data, flagged", "ghost")]
    p += [node(330, 180, 200, 110, "Trail context", ["trail x date,", "4 calls in parallel"], "focal"),
          node(580, 180, 180, 110, "Feasibility", ["start 100", "minus penalties"])]
    p += [node(830, 130, 320, 70, "trailStatus", "closure status or heuristic"), node(830, 220, 320, 70, "permitSlots", "slots left or heuristic"),
          node(830, 310, 320, 80, "generateItinerary", ["Claude, key stays here", "answer parsed as JSON"], "store")]
    p += [wire([(260, 170), (295, 170), (295, 215), (330, 215)]), wire([(260, 270), (295, 270), (295, 250), (330, 250)]),
          wire([(260, 360), (310, 360), (310, 275), (330, 275)], dashed=True, start=False, end=False),
          wire([(530, 235), (580, 235)], accent=True),
          wire([(430, 180), (430, 150), (815, 150), (815, 165), (830, 165)]), wire([(815, 165), (815, 255), (830, 255)]),
          wire([(670, 290), (670, 350), (830, 350)], accent=True), label(745, 342, "score + context", size=11)]
    p += [legend(450, [("focal", "assembles the context"), ("store", "AI, server side only"), ("ghost", "fallback, shown as estimated")])]
    return figure(480, "ENGINE · WHAT HAPPENS WHEN YOU PICK A DATE", p, "Engine",
                  "The browser gathers weather, nearby places, status and permit slots for each trail and date, computes a feasibility score, then asks a server function to build the itinerary with Claude.")


if __name__ == "__main__":
    for name, s in (("hero.svg", hero()), ("stats.svg", stats()), ("fig-engine.svg", pipeline())):
        (OUT / name).write_text(s)
        print("wrote", name)
