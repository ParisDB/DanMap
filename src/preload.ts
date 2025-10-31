import { contextBridge, ipcRenderer } from "electron";
import type {
  PipelineRunRequest,
  PipelineRunResult
} from "./common/types.js";

const api = {
  selectRawInput: (): Promise<string | undefined> =>
    new Promise((resolve) => {
      const replyChannel = "dialog:selectedRawInput";

      const handler = (_event: Electron.IpcRendererEvent, filePath?: string) => {
        ipcRenderer.removeListener(replyChannel, handler);
        resolve(filePath ?? undefined);
      };

      ipcRenderer.once(replyChannel, handler);
      ipcRenderer.send("dialog:selectRawInput");
    }),
  runPipeline: (payload: PipelineRunRequest): Promise<PipelineRunResult> =>
    ipcRenderer.invoke("pipeline:run", payload),
  getForceTypes: (): Promise<Array<{ label: string; value: number }>> =>
    ipcRenderer.invoke("pipeline:forceTypes"),
  openPath: (target: string): Promise<boolean> =>
    ipcRenderer.invoke("system:openPath", target)
};

contextBridge.exposeInMainWorld("danmap", api);

export type DanMapApi = typeof api;
