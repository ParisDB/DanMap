"""
Placeholder pipeline entry point.

Replace this file with your actual implementation. The Electron UI calls this
script with the arguments defined in `config/pipeline.json`.
"""

from __future__ import annotations

import argparse
import pathlib
import sys


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw-input", required=True, help="Path to the input spreadsheet.")
    parser.add_argument("--artifact-name", required=True, help="Name for the generated artifact.")
    parser.add_argument(
        "--force-type",
        required=True,
        type=int,
        help="Domain specific force type code.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()

    print(f"[python] Running pipeline with {args.raw_input=}, {args.artifact_name=}, {args.force_type=}")

    # TODO: Replace this with the real pipeline steps. For now we create a dummy artefact.
    output_dir = pathlib.Path.cwd() / "artifacts"
    output_dir.mkdir(exist_ok=True)
    output_path = output_dir / f"{args.artifact_name}.txt"
    output_path.write_text(
        f"Placeholder output for {args.artifact_name} using {args.raw_input} (force={args.force_type}).\n",
        encoding="utf-8",
    )

    print(f"OUTPUT_PATH={output_path}")
    print("[python] Done.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
