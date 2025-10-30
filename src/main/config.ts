import { app } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { PipelineConfig } from "../common/types.js";

const DEFAULT_CONFIG: PipelineConfig = {
  pythonExecutable: "python",
  script: "python/run_pipeline.py"
};

let cachedConfig: PipelineConfig | null = null;

const basePath = () => {
  if (app.isPackaged) {
    return process.resourcesPath;
  }

  return path.resolve(__dirname, "..", "..");
};

const configPath = () => {
  if (process.env.PIPELINE_CONFIG_PATH) {
    return process.env.PIPELINE_CONFIG_PATH;
  }

  return path.join(basePath(), "config", "pipeline.json");
};

export async function loadPipelineConfig(): Promise<PipelineConfig> {
  if (cachedConfig) {
    return cachedConfig;
  }

  try {
    const rawConfig = await fs.readFile(configPath(), "utf-8");
    const parsed = JSON.parse(rawConfig) as PipelineConfig;
    cachedConfig = {
      ...DEFAULT_CONFIG,
      ...parsed
    };
    return cachedConfig;
  } catch (error) {
    if (app.isPackaged) {
      throw new Error(
        `Unable to load pipeline configuration at ${configPath()}: ${(error as Error).message}`
      );
    }

    console.warn(
      `Using default pipeline configuration. Could not read ${configPath()}:`,
      (error as Error).message
    );
    cachedConfig = DEFAULT_CONFIG;
    return cachedConfig;
  }
}

export const resolveResourcePath = (relativePath: string): string =>
  path.resolve(basePath(), relativePath);
