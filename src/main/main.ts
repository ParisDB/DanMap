import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import path from "node:path";
import { PipelineRunRequest } from "../common/types.js";
import { getForceTypeOptions, runPipeline } from "./pipeline.js";
import { resolveResourcePath } from "./config.js";

const isDevelopment = !app.isPackaged;
let mainWindow: BrowserWindow | null = null;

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

  window.on("closed", () => {
    mainWindow = null;
  });

  mainWindow = window;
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

ipcMain.on("dialog:selectRawInput", async (event) => {
  const browserWindow =
    BrowserWindow.fromWebContents(event.sender) ??
    BrowserWindow.getFocusedWindow() ??
    mainWindow ??
    BrowserWindow.getAllWindows()[0];

  try {
    const { canceled, filePaths } = await dialog.showOpenDialog(browserWindow ?? undefined, {
      title: "Choose raw input file",
      buttonLabel: "Use this file",
      properties: ["openFile", "dontAddToRecent"],
      defaultPath: app.getPath("documents"),
      filters: [
        { name: "Spreadsheet", extensions: ["csv", "xls", "xlsx", "xsl", "tsv"] },
        { name: "All Files", extensions: ["*"] }
      ]
    });

    event.sender.send("dialog:selectedRawInput", canceled ? undefined : filePaths[0]);
  } catch (error) {
    console.error("Failed to open file dialog:", error);
    event.sender.send("dialog:selectedRawInput", undefined);
  }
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
