#!/usr/bin/env python3
"""
Generate razor-sharp 2400x1260 (1200x630 @ 2x DPR) per-project Open Graph cards
in public/og/<slug>.png using headless Chrome + real Redaction 35 & Ioskeley Mono fonts.
"""
import base64
import html
import json
import os
import subprocess
import sys
import tempfile

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PUBLIC_DIR = os.path.join(os.getcwd(), "public")
OUT_DIR = os.path.join(PUBLIC_DIR, "og")


def font_b64(filename: str) -> str:
    with open(os.path.join(PUBLIC_DIR, "fonts", filename), "rb") as f:
        return base64.b64encode(f.read()).decode("ascii")


def read_projects():
    result = subprocess.check_output(
        [
            "node",
            "--input-type=module",
            "-e",
            'import { PROJECTS } from "./src/data/projects.ts"; console.log(JSON.stringify(PROJECTS));',
        ],
        text=True,
    )
    projects = json.loads(result)
    slugs = set(sys.argv[1:])
    if slugs - {project["slug"] for project in projects}:
        sys.exit("Unknown project: " + ", ".join(sorted(slugs - {p["slug"] for p in projects})))
    return [project for project in projects if not slugs or project["slug"] in slugs]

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
    transform: scaleX(1.38);
    transform-origin: left center;
    max-width: 340px;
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
  .plate[src$="oscar-logo.svg"] {{
    filter: brightness(0) invert(1);
    width: 70%;
  }}
</style>
</head>
<body>
  <div class="card">
    <div class="left">
      <div class="eyebrow">
        <img src="{base}/rd-mark.png" alt="" />
        {byline}
        <span>{date}</span>
      </div>
      <div class="hero">
        <h1>{title}</h1>
        <p class="summary">{summary}</p>
      </div>
      <div class="foot">
        <div class="hatch"></div>
        <div class="url">capon.io{path}</div>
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
    projects = read_projects()
    if not sys.argv[1:]:
        projects.append({
            "slug": "",
            "title": "Tika Capon",
            "date": "Robotics & Design",
            "summary": "",
            "coverImage": next(p["coverImage"] for p in projects if p["slug"] == "canis"),
        })
    os.makedirs(OUT_DIR, exist_ok=True)
    redaction_b64 = font_b64("Redaction35-Bold.woff2")
    mono_b64 = font_b64("IoskeleyMono-Regular.woff2")
    base_file = f"file://{PUBLIC_DIR}"
    with tempfile.TemporaryDirectory() as tmp:
        for p in projects:
            title_size = 64 if len(p["title"]) <= 15 else 44
            doc = TEMPLATE.format(
                base=base_file,
                redaction_b64=redaction_b64,
                mono_b64=mono_b64,
                title=html.escape(p["title"]),
                byline="<span>Tika Capon /</span>" if p["slug"] else "",
                date=html.escape(p["date"]),
                summary=html.escape(p["summary"]),
                path=f"/projects/{p['slug']}" if p["slug"] else "",
                cover=p["coverImage"],
                title_size=title_size,
            )
            html_path = os.path.join(tmp, f"{p['slug']}.html")
            out_path = (os.path.join(OUT_DIR, f"{p['slug']}.png") if p["slug"]
                        else os.path.join(PUBLIC_DIR, "opengraph-image.png"))
            with open(html_path, "w", encoding="utf-8") as f:
                f.write(doc)

            subprocess.run(
                [
                    CHROME,
                    "--headless=new",
                    f"--user-data-dir={tmp}/chrome",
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
