import type { DanMapApi } from "../preload";

declare global {
  interface Window {
    danmap?: DanMapApi;
  }
}
