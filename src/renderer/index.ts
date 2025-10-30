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

const setStatus = (message: string) => {
  statusMessage.textContent = message;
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

  await populateForceTypes();

  selectInputButton.addEventListener("click", async () => {
    if (!api) {
      return;
    }

    const result = await api.selectRawInput();
    if (!result) {
      selectedRawInput = undefined;
      selectedFileLabel.textContent = "No file selected";
      selectedFileLabel.classList.remove("has-file");
      selectedFileLabel.removeAttribute("title");
      return;
    }

    selectedRawInput = result;
    selectedFileLabel.textContent = formatPathForDisplay(result);
    selectedFileLabel.classList.add("has-file");
    selectedFileLabel.title = result;
    setStatus("Input ready. Fill in the rest and run the pipeline.");
  });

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
