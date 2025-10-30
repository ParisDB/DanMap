import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import path from "node:path";
import { PipelineRunRequest } from "../common/types.js";
import { getForceTypeOptions, runPipeline } from "./pipeline.js";
import { resolveResourcePath } from "./config.js";

const isDevelopment = !app.isPackaged;

const createMainWindow = async (): Promise<BrowserWindow> => {
  const window = new BrowserWindow({
    width: 1024,
    height: 720,
    minWidth: 960,
    minHeight: 600,
    title: "DanMap Pipeline",
    webPreferences: {
      preload: path.join(__dirname, "../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const rendererPath = path.join(__dirname, "../renderer/index.html");
  await window.loadFile(rendererPath);

  if (isDevelopment) {
    window.webContents.openDevTools({ mode: "detach" });
  }

  return window;
};

app.whenReady().then(() => {
  createMainWindow().catch((error) => {
    console.error("Failed to start application", error);
    app.quit();
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow().catch((error) => {
        console.error("Failed to re-create window", error);
      });
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

ipcMain.handle("dialog:selectRawInput", async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    title: "Choose raw input file",
    properties: ["openFile"],
    filters: [
      { name: "Spreadsheet", extensions: ["csv", "xls", "xlsx"] },
      { name: "All Files", extensions: ["*"] }
    ]
  });

  if (canceled || filePaths.length === 0) {
    return undefined;
  }

  return filePaths[0];
});

ipcMain.handle("pipeline:run", async (_event, payload: PipelineRunRequest) => {
  return runPipeline(payload);
});

ipcMain.handle("pipeline:forceTypes", async () => getForceTypeOptions());

ipcMain.handle("system:openPath", async (_event, target: string) => {
  if (!target) {
    return false;
  }

  const resolved = path.isAbsolute(target) ? target : resolveResourcePath(target);
  const result = await shell.openPath(resolved);
  return result.length === 0;
});
