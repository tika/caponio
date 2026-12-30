"""Read the same project catalogue the site renders."""

import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def read_projects():
    return json.loads(subprocess.check_output(
        [
            "node", "--input-type=module", "-e",
            'import { PROJECTS } from "./src/data/projects.ts"; console.log(JSON.stringify(PROJECTS));',
        ],
        cwd=ROOT,
    ))
