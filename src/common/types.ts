export type PipelineRunRequest = {
  rawInput: string;
  artifactName: string;
  forceType: number;
  extraArgs?: string[];
};

export type PipelineRunResult = {
  success: boolean;
  exitCode: number | null;
  log: string[];
  error?: string;
  outputPath?: string;
};

export type PipelineConfig = {
  pythonExecutable: string;
  script: string;
  workingDirectory?: string;
  defaultArgs?: string[];
  forceTypes?: Array<{ label: string; value: number }>;
};
