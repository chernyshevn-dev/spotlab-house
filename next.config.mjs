const basePath = process.env.DEPLOY_TARGET === "amvera" ? "" : "/spotlab-house";
export default {
  output: "export",
  basePath,
  assetPrefix: basePath,
  images: { unoptimized: true },
  trailingSlash: true,
  devIndicators: false,
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};
