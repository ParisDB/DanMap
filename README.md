# DanMap Pipeline Desktop

Electron desktop application that lets non-technical teammates run your Python
pipeline locally with a friendly UI. The app ships with configuration hooks so
you can swap in your own `run_pipeline.py`, Python environment, and arguments
without touching the UI code.

## Project layout

- `src/main` — Electron main process, IPC handlers, and pipeline integration.
- `src/preload.ts` — Secure bridge exposing a typed API to the renderer.
- `src/renderer` — Vanilla TypeScript UI for selecting files and starting runs.
- `config/pipeline.json` — Points the app at the Python interpreter/script and
  defines UI options such as force types.
- `python/` — Placeholder for your virtual environment, `requirements.txt`, and
  the real `run_pipeline.py`. Everything inside this folder is bundled with the
  installer.
- `build/` — Place icons and other installer assets here (e.g. `icon.ico`).

## Prerequisites

- Node.js 18 or newer.
- Python 3.x and the ability to create a virtual environment.
- On Windows, the `py` launcher or `python` available on the `PATH` so you can
  set up the bundled interpreter.

## Quick start

1. Install Node dependencies:

   ```sh
   npm install
   ```

2. Prepare the Python environment inside the `python` folder:

   - **Windows (PowerShell):**

     ```powershell
     cd python
     py -3 -m venv venv
     .\venv\Scripts\activate
     pip install -r requirements.txt
     ```

   - **macOS / Linux (bash or zsh):**

     ```sh
     cd python
     python3 -m venv venv
     source venv/bin/activate
     pip install -r requirements.txt
     ```

3. Update `config/pipeline.json` so `pythonExecutable` points at your interpreter
   (`python/venv/Scripts/python.exe` on Windows, `python/venv/bin/python` on
   macOS) and `script` points at your `run_pipeline.py`.

4. Start the app in development mode (auto-rebuild + auto-reload):

   ```sh
   npm run dev
   ```

5. Build a production package (creates an installer in `release/`):

   ```sh
   npm run package
   ```

## Customising the pipeline hook

- `config/pipeline.json` merges with sensible defaults. All paths are resolved
  relative to the project root during development and to `process.resourcesPath`
  in a packaged build.
- `forceTypes` is rendered as the dropdown in the UI. You can rename or remove
  options here without touching the TypeScript code.
- The renderer sends `--raw-input`, `--artifact-name`, and `--force-type`
  arguments to `run_pipeline.py`. Any extra words entered in the "Additional
  arguments" box are appended for power users.
- The Python script can hint at the generated artefact by printing
  `OUTPUT_PATH=/absolute/path/to/result`. The UI picks this up and enables the
  “Open output folder” button.

## Distributing to colleagues

1. Run `npm run package` on the platform you want to target.
   - On **Windows** this produces an `.exe` installer (and optionally a portable
     build if you tweak the config) inside `release/`.
   - On **macOS** you get a `.dmg` disk image and an unsigned `.app` bundle in
     `release/`. Users will need to right-click → Open the first time unless you
     codesign and notarise the binary.
2. Share the installer file. During install, the bundled `python/` directory is
   copied next to the app so archaeologists never need to touch the command
   line.
3. If you update dependencies or pipeline logic, rebuild the installer and send
   the new version. Keep the semantic version in `package.json` up to date so
   operating systems recognise upgrades.

## Next ideas

- Add auto-updates with `electron-updater` if you want to push releases without
  manual installers.
- Consider signing the Windows binary before sharing outside your organisation.
- If you later support multiple back-ends, extend `config/pipeline.json` with a
  `mode` field and switch between executables in `src/main/pipeline.ts`.

## Useful scripts

- `npm run dev` — build everything in watch mode, auto-relaunch Electron.
- `npm run build` — one-off build to `dist/`.
- `npm run package` — package for your current platform using `electron-builder`.
- `npm run typecheck` — TypeScript type checking without emitting files.
