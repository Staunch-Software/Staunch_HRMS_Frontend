// Builds the candidate portal into build-candidate/ (careers and pre-joining
// only). Usage: node scripts/build-candidate.js   (or npm run build:candidate)
const { spawnSync } = require("child_process");

const env = {
  ...process.env,
  REACT_APP_SURFACE: "candidate",
  BUILD_PATH: process.env.BUILD_PATH || "build-candidate",
  REACT_APP_API_BASE_URL: process.env.REACT_APP_API_BASE_URL || "/api/v1",
  GENERATE_SOURCEMAP: process.env.GENERATE_SOURCEMAP || "false",
};
const bin = require.resolve("react-scripts/bin/react-scripts.js");
const result = spawnSync(process.execPath, [bin, "build"], { env, stdio: "inherit" });
process.exit(result.status === null ? 1 : result.status);
