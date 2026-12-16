import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  timeout: process.env.SHOTS ? 120000 : 60000,
  workers: 2,
  use: { baseURL: "http://127.0.0.1:4176/spotlab-house/" },
  webServer: {
    reuseExistingServer: !!process.env.EXTERNAL_SERVER,
    command:
      "vite preview --outDir out --base /spotlab-house/ --host 127.0.0.1 --port 4176 --strictPort --bypass-lock",
    url: "http://127.0.0.1:4176/spotlab-house/",
  },
  projects: (["chromium", "webkit"] as const).flatMap((browserName) =>
    [
      { width: 1440, height: 900 },
      { width: 1280, height: 800 },
      { width: 390, height: 844 },
    ].map((viewport) => ({
      name: browserName + "-" + viewport.width,
      use: {
        browserName,
        viewport,
        hasTouch: viewport.width === 390,
        launchOptions: {
          executablePath:
            browserName === "chromium" ? process.env.CHROMIUM_PATH : undefined,
        },
      },
    })),
  ),
});
