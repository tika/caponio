#!/usr/bin/env python3
"""
Generate razor-sharp 2400x1260 (1200x630 @ 2x DPR) per-project Open Graph cards
in public/og/<slug>.png using headless Chrome + real Redaction 35 & Ioskeley Mono fonts.
"""
import base64
import html
import os
import subprocess
import tempfile

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PUBLIC_DIR = os.path.join(os.getcwd(), "public")
OUT_DIR = os.path.join(PUBLIC_DIR, "og")


def font_b64(filename: str) -> str:
    with open(os.path.join(PUBLIC_DIR, "fonts", filename), "rb") as f:
        return base64.b64encode(f.read()).decode("ascii")

PROJECTS = [
    {
        "slug": "opendose",
        "title": "OpenDose",
        "date": "March 2026",
        "summary": "Rotary indexing pill dispenser with radial dosing wells, captive central fastener, and tool-free refill geometry.",
        "cover": "/projects/opendose-y2k.png",
    },
    {
        "slug": "jumping-robot",
        "title": "Jumping Robot",
        "date": "February 2026",
        "summary": "Spring-loaded articulated leg linkage combining rolling locomotion with high-impulse vertical jumping and compliant landing.",
        "cover": "/projects/jumping-robot-y2k.png",
    },
    {
        "slug": "ear-cuff",
        "title": "Ear Cuff",
        "date": "January 2026",
        "summary": "Sculptural metallic wearable exploring continuous variable-radius surfacing, anatomical retention, and mirror-finished cast geometry.",
        "cover": "/projects/ear-cuff-y2k.png",
    },
    {
        "slug": "agent-harness",
        "title": "Agent Harness",
        "date": "November 2025",
        "summary": "Durable agent execution runtime built for Interfere’s self-healing software: deterministic resume semantics and bounded fan-out.",
        "cover": "/projects/agent-harness-y2k.png",
    },
    {
        "slug": "haptic-rotary-dial",
        "title": "Haptic Rotary Dial",
        "date": "September 2025",
        "summary": "Brushless field-oriented desktop controller with software-defined magnetic detents, machined knurled cap, and 14-bit optical encoder.",
        "cover": "/projects/tactile-dial-y2k.png",
    },
    {
        "slug": "tendon-gripper",
        "title": "Tendon Gripper",
        "date": "June 2025",
        "summary": "Underactuated three-finger cable-driven end-effector using living flexure hinges for self-centering grasp compliance.",
        "cover": "/projects/tendon-gripper-y2k.png",
    },
    {
        "slug": "imu-telemetry-pod",
        "title": "IMU Telemetry Pod",
        "date": "October 2024",
        "summary": "Wireless 9-DOF inertial telemetry node for logging joint angular velocity and impact loads on untethered legged prototypes.",
        "cover": "/projects/imu-mocap-y2k.png",
    },
    {
        "slug": "planar-linkage-solver",
        "title": "Planar Linkage Solver",
        "date": "May 2024",
        "summary": "Browser-based kinematic synthesizer for four-bar and six-bar mechanisms with live coupler-curve tracing and transmission-angle bounds.",
        "cover": "/projects/kinematics-sim-y2k.png",
    },
]

TEMPLATE = """<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face {{
    font-family: "Redaction 35";
    src: url("data:font/woff2;base64,{redaction_b64}") format("woff2");
    font-weight: 700;
    font-style: normal;
  }}
  @font-face {{
    font-family: "Ioskeley Mono";
    src: url("data:font/woff2;base64,{mono_b64}") format("woff2");
    font-weight: 400;
    font-style: normal;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #002FFF;
    color: #FFFFFF;
    font-family: "Ioskeley Mono", ui-monospace, monospace;
    -webkit-font-smoothing: antialiased;
  }}
  .card {{
    width: 1200px;
    height: 630px;
    padding: 64px 72px;
    display: grid;
    grid-template-columns: 470px 1fr;
    gap: 36px;
    align-items: stretch;
  }}
  .left {{
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }}
  .eyebrow {{
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 16px;
    color: rgba(255,255,255,0.82);
    letter-spacing: -0.01em;
  }}
  .eyebrow img {{
    width: 34px;
    height: 17px;
    object-fit: contain;
    display: block;
  }}
  .hero {{
    display: flex;
    flex-direction: column;
    gap: 22px;
  }}
  h1 {{
    font-family: "Redaction 35", serif;
    font-weight: 700;
    font-size: {title_size}px;
    line-height: 0.96;
    letter-spacing: -0.03em;
    transform: scaleX(1.18);
    transform-origin: left center;
    max-width: 390px;
  }}
  .summary {{
    font-size: 15.5px;
    line-height: 1.6;
    color: rgba(255,255,255,0.86);
    max-width: 42ch;
  }}
  .foot {{
    display: flex;
    flex-direction: column;
    gap: 14px;
  }}
  .hatch {{
    height: 8px;
    width: 300px;
    background-image: repeating-linear-gradient(
      -45deg,
      rgba(255,255,255,0.45) 0 1px,
      transparent 1px 10px
    );
  }}
  .url {{
    font-size: 15px;
    color: rgba(255,255,255,0.85);
  }}
  .right {{
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
  }}
  .plate {{
    width: 100%;
    max-height: 510px;
    object-fit: contain;
    mix-blend-mode: screen;
    display: block;
  }}
</style>
</head>
<body>
  <div class="card">
    <div class="left">
      <div class="eyebrow">
        <img src="{base}/rd-mark.png" alt="" />
        <span>Tika Capon</span>
        <span style="opacity:0.55">/</span>
        <span>{date}</span>
      </div>
      <div class="hero">
        <h1>{title}</h1>
        <p class="summary">{summary}</p>
      </div>
      <div class="foot">
        <div class="hatch"></div>
        <div class="url">capon.io/projects/{slug}</div>
      </div>
    </div>
    <div class="right">
      <img class="plate" src="{base}{cover}" alt="" />
    </div>
  </div>
</body>
</html>
"""


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    redaction_b64 = font_b64("Redaction35-Bold.woff2")
    mono_b64 = font_b64("IoskeleyMono-Regular.woff2")
    base_file = f"file://{PUBLIC_DIR}"
    with tempfile.TemporaryDirectory() as tmp:
        for p in PROJECTS:
            title_size = 64 if len(p["title"]) <= 15 else 54
            doc = TEMPLATE.format(
                base=base_file,
                redaction_b64=redaction_b64,
                mono_b64=mono_b64,
                title=html.escape(p["title"]),
                date=html.escape(p["date"]),
                summary=html.escape(p["summary"]),
                slug=p["slug"],
                cover=p["cover"],
                title_size=title_size,
            )
            html_path = os.path.join(tmp, f"{p['slug']}.html")
            out_path = os.path.join(OUT_DIR, f"{p['slug']}.png")
            with open(html_path, "w", encoding="utf-8") as f:
                f.write(doc)

            subprocess.run(
                [
                    CHROME,
                    "--headless=new",
                    "--disable-gpu",
                    "--hide-scrollbars",
                    "--force-device-scale-factor=2",
                    "--window-size=1200,630",
                    "--virtual-time-budget=2000",
                    f"--screenshot={out_path}",
                    f"file://{html_path}",
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            size_kb = os.path.getsize(out_path) / 1024
            print(f"Generated {out_path} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    main()
