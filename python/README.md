# Python Assets

Place your Python virtual environment and pipeline files in this folder.

Recommended layout:

```
python/
├── requirements.txt
├── run_pipeline.py
└── venv/
    ├── Scripts/python.exe    # Windows interpreter
    └── bin/python            # macOS / Linux interpreter
```

## Quick start

1. Create a virtual environment inside this directory:

   - **Windows**

     ```powershell
     py -3 -m venv venv
     ```

   - **macOS / Linux**

     ```sh
     python3 -m venv venv
     ```

2. Activate it and install the dependencies:

   - **Windows**

     ```powershell
     .\venv\Scripts\activate
     pip install -r requirements.txt
     ```

   - **macOS / Linux**

     ```sh
     source venv/bin/activate
     pip install -r requirements.txt
     ```

3. Make sure `config/pipeline.json` points at the interpreter (`python/venv/Scripts/python.exe`)
   on Windows or (`python/venv/bin/python`) on macOS, and the script
   (`python/run_pipeline.py`).

During packaging the entire `python` directory is copied next to the application,
so ensure it only contains the files you want to redistribute.
