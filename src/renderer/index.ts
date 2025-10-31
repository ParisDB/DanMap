import type {
  PipelineRunRequest,
  PipelineRunResult
} from "../common/types.js";
import type { DanMapApi } from "../preload";

const selectInputButton = document.querySelector(
  "#select-input"
) as HTMLButtonElement;
const runButton = document.querySelector("#run-pipeline") as HTMLButtonElement;
const openOutputButton = document.querySelector(
  "#open-output"
) as HTMLButtonElement;
const selectedFileLabel = document.querySelector(
  "#selected-file"
) as HTMLSpanElement;
const selectedFilePath = document.querySelector(
  "#selected-file-path"
) as HTMLSpanElement;
const fileInput = document.querySelector("#raw-input") as HTMLInputElement;
const artifactInput = document.querySelector(
  "#artifact-name"
) as HTMLInputElement;
const forceTypeSelect = document.querySelector("#force-type") as HTMLSelectElement;
const extraArgsInput = document.querySelector(
  "#extra-args"
) as HTMLTextAreaElement;
const statusMessage = document.querySelector(
  "#status-message"
) as HTMLParagraphElement;
const logWindow = document.querySelector("#log-window") as HTMLPreElement;
const logMeta = document.querySelector("#log-meta") as HTMLSpanElement;

let selectedRawInput: string | undefined;
let lastOutputPath: string | undefined;
let api: DanMapApi | undefined;
let nativePickerAvailable = true;

const setStatus = (message: string) => {
  statusMessage.textContent = message;
};

const resetSelectedFile = () => {
  selectedRawInput = undefined;
  selectedFileLabel.textContent = "No file selected";
  selectedFileLabel.classList.remove("has-file");
  selectedFileLabel.removeAttribute("title");
  selectedFilePath.textContent = "Waiting for a file selection…";
  if (fileInput) {
    fileInput.value = "";
  }
};

const appendLogs = (result: PipelineRunResult) => {
  logWindow.textContent = result.log.length
    ? result.log.join("\n")
    : "No output from the pipeline.";
  logMeta.textContent = result.log.length
    ? `Last update: ${new Date().toLocaleTimeString()}`
    : "";
};

const formatPathForDisplay = (path: string) => {
  const segments = path.split(/[/\\]/);
  const fileName = segments.at(-1) ?? path;
  if (path.length <= 60) {
    return fileName;
  }

  const parent = segments.slice(-2, -1)[0];
  return parent ? `${parent}/${fileName}` : fileName;
};

const populateForceTypes = async () => {
  if (!api) {
    return;
  }

  const forceTypes = await api.getForceTypes();
  forceTypes.forEach(({ label, value }) => {
    const option = document.createElement("option");
    option.value = String(value);
    option.textContent = `${label} (${value})`;
    forceTypeSelect.appendChild(option);
  });
  forceTypeSelect.value = "4";
};

const applySelectedFile = (fullPath: string) => {
  selectedRawInput = fullPath;
  selectedFileLabel.textContent = formatPathForDisplay(fullPath);
  selectedFileLabel.classList.add("has-file");
  selectedFileLabel.title = fullPath;
  selectedFilePath.textContent = fullPath;
  setStatus("Input ready. Fill in the rest and run the pipeline.");
};

const parseExtraArgs = (input: string): string[] => {
  if (!input.trim()) {
    return [];
  }

  return input
    .split(/\s+/)
    .filter(Boolean);
};

const runPipeline = async () => {
  if (!selectedRawInput) {
    setStatus("Please choose an input file first.");
    return;
  }

  const artifactName = artifactInput.value.trim();
  if (!artifactName) {
    setStatus("Artifact name is required.");
    return;
  }

  runButton.disabled = true;
  openOutputButton.disabled = true;
  setStatus("Running pipeline…");
  logWindow.textContent = "Waiting for output…";

  const payload: PipelineRunRequest = {
    rawInput: selectedRawInput,
    artifactName,
    forceType: Number.parseInt(forceTypeSelect.value, 10),
    extraArgs: parseExtraArgs(extraArgsInput.value)
  };

  try {
    if (!api) {
      throw new Error("Bridge unavailable");
    }

    const result = await api.runPipeline(payload);
    appendLogs(result);

    if (result.success) {
      setStatus("Pipeline completed successfully.");
      if (result.outputPath) {
        lastOutputPath = result.outputPath;
        openOutputButton.disabled = false;
      }
    } else {
      setStatus(
        `Pipeline failed. Exit code: ${
          result.exitCode ?? "unknown"
        }. Check the logs below.`
      );
    }
  } catch (error) {
    console.error(error);
    setStatus(`Unexpected error: ${(error as Error).message}`);
    logWindow.textContent = (error as Error).stack ?? String(error);
  } finally {
    runButton.disabled = false;
  }
};

const boot = async () => {
  if (!window.danmap) {
    setStatus(
      "The application bridge is not available. Please restart the app or contact support."
    );
    runButton.disabled = true;
    openOutputButton.disabled = true;
    selectInputButton.disabled = true;
    return;
  }

  api = window.danmap;

  resetSelectedFile();

  await populateForceTypes();

  selectInputButton.addEventListener("click", async () => {
    const fallbackToBrowserFilePicker = () => {
      if (!fileInput) {
        return;
      }

      fileInput.click();
    };

    if (!api || !nativePickerAvailable) {
      fallbackToBrowserFilePicker();
      return;
    }

    let result: string | undefined;
    try {
      result = await api.selectRawInput();
    } catch (error) {
      console.error("Failed to open native file dialog", error);
      nativePickerAvailable = false;
      setStatus(
        'Unable to open the system file picker. Click "Choose file..." again to use the fallback picker.'
      );
      fallbackToBrowserFilePicker();
      return;
    }

    if (!result) {
      nativePickerAvailable = false;
      setStatus(
        'Unable to open the system file picker. Click "Choose file..." again to use the fallback picker.'
      );
      fallbackToBrowserFilePicker();
      return;
    }

    applySelectedFile(result);
  });

  if (fileInput) {
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) {
        resetSelectedFile();
        return;
      }

      const withPath = file as File & { path?: string };
      const fullPath = withPath.path ?? file.name;

      if (!withPath.path) {
        setStatus(
          "Selected file, but the full path is unavailable. Please use the desktop app's file picker."
        );
      }

      applySelectedFile(fullPath);
    });
  }

  runButton.addEventListener("click", () => {
    void runPipeline();
  });

  openOutputButton.addEventListener("click", async () => {
    if (!lastOutputPath) {
      return;
    }

    if (!api) {
      return;
    }

    const success = await api.openPath(lastOutputPath);
    if (!success) {
      setStatus("Could not open the output location automatically.");
    }
  });
};

void boot();
