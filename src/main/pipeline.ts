import { spawn } from "node:child_process";
import path from "node:path";
import {
  PipelineConfig,
  PipelineRunRequest,
  PipelineRunResult
} from "../common/types.js";
import { loadPipelineConfig, resolveResourcePath } from "./config.js";

const normaliseArgs = (request: PipelineRunRequest, config: PipelineConfig): string[] => {
  const args: string[] = [];

  if (config.defaultArgs?.length) {
    args.push(...config.defaultArgs);
  }

  args.push(
    resolveResourcePath(config.script),
    "--raw-input",
    request.rawInput,
    "--artifact-name",
    request.artifactName,
    "--force-type",
    String(request.forceType)
  );

  if (request.extraArgs?.length) {
    args.push(...request.extraArgs);
  }

  return args;
};

const normaliseCwd = (config: PipelineConfig): string =>
  config.workingDirectory
    ? resolveResourcePath(config.workingDirectory)
    : path.dirname(resolveResourcePath(config.script));

const splitLines = (chunk: Buffer | string): string[] =>
  chunk
    .toString()
    .split(/\r?\n/)
    .filter(Boolean);

export const runPipeline = async (
  request: PipelineRunRequest
): Promise<PipelineRunResult> => {
  const config = await loadPipelineConfig();
  const pythonExecutable = resolveResourcePath(config.pythonExecutable);
  const args = normaliseArgs(request, config);
  const cwd = normaliseCwd(config);

  return new Promise<PipelineRunResult>((resolve) => {
    const log: string[] = [];
    let outputPath: string | undefined;

    const child = spawn(pythonExecutable, args, {
      cwd,
      env: {
        ...process.env,
        PYTHONPATH: cwd
      },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });

    child.stdout.on("data", (chunk) => {
      const lines = splitLines(chunk);
      log.push(...lines.map((line) => `[stdout] ${line}`));

      // Capture a convention-based output file hint if provided.
      const marker = lines.find((line) => line.startsWith("OUTPUT_PATH="));
      if (marker) {
        outputPath = marker.replace("OUTPUT_PATH=", "").trim();
      }
    });

    child.stderr.on("data", (chunk) => {
      const lines = splitLines(chunk);
      log.push(...lines.map((line) => `[stderr] ${line}`));
    });

    child.on("close", (code) => {
      resolve({
        success: code === 0,
        exitCode: code,
        log,
        outputPath,
        error: code === 0 ? undefined : log.join("\n")
      });
    });

    child.on("error", (error) => {
      log.push(`[error] ${error.message}`);
      resolve({
        success: false,
        exitCode: null,
        log,
        error: error.message
      });
    });
  });
};

export const getForceTypeOptions = async (): Promise<
  Array<{ label: string; value: number }>
> => {
  const config = await loadPipelineConfig();
  if (config.forceTypes && config.forceTypes.length > 0) {
    return config.forceTypes;
  }

  return [
    { label: "Type 1", value: 1 },
    { label: "Type 2", value: 2 },
    { label: "Type 3", value: 3 },
    { label: "Type 4", value: 4 }
  ];
};
