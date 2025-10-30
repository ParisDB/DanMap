import { contextBridge, ipcRenderer } from "electron";
import type {
  PipelineRunRequest,
  PipelineRunResult
} from "./common/types.js";

const api = {
  selectRawInput: (): Promise<string | undefined> =>
    ipcRenderer.invoke("dialog:selectRawInput"),
  runPipeline: (payload: PipelineRunRequest): Promise<PipelineRunResult> =>
    ipcRenderer.invoke("pipeline:run", payload),
  getForceTypes: (): Promise<Array<{ label: string; value: number }>> =>
    ipcRenderer.invoke("pipeline:forceTypes"),
  openPath: (target: string): Promise<boolean> =>
    ipcRenderer.invoke("system:openPath", target)
};

contextBridge.exposeInMainWorld("danmap", api);

export type DanMapApi = typeof api;
