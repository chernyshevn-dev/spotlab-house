import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  workers: 2,
  use: { baseURL: "http://127.0.0.1:4173" },
  webServer: [
    {
      command: "serve out -l 4173 --no-clipboard",
      url: "http://127.0.0.1:4173",
      reuseExistingServer: true,
    },
    {
      command: "vite --host 127.0.0.1 --port 4174 --strictPort --bypass-lock",
      url: "http://127.0.0.1:4174/e2e/three.html",
    },
  ],
  projects: (["chromium", "webkit"] as const).flatMap((browserName) =>
    [
      { width: 1440, height: 900 },
      { width: 390, height: 844 },
    ].map((viewport) => ({
      name: browserName + "-" + viewport.width,
      use: {
        browserName,
        viewport,
        launchOptions: {
          executablePath:
            browserName === "chromium" ? process.env.CHROMIUM_PATH : undefined,
        },
      },
    })),
  ),
});
