import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

if (process.argv.length !== 2) {
  console.error("Run npm run dev without arguments. This launcher only runs the synthetic local Worker.");
  process.exitCode = 2;
} else {
  const cwd = fileURLToPath(new URL(".", import.meta.url));
  const cli = fileURLToPath(new URL("../node_modules/wrangler/bin/wrangler.js", import.meta.url));
  // Keep ordinary OS paths, but no provider keys, deploy tokens, or config overrides.
  const allowed = new Set(["path", "pathext", "systemroot", "windir", "comspec", "tmp", "temp", "tmpdir", "home", "userprofile", "appdata", "localappdata", "systemdrive"]);
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => allowed.has(key.toLowerCase())));
  Object.assign(env, {
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
    CLOUDFLARE_INCLUDE_PROCESS_ENV: "false",
    WRANGLER_SEND_METRICS: "false",
  });
  const child = spawn(process.execPath, [cli, "dev", "--config", "wrangler.json", "--local",
    "--ip", "127.0.0.1", "--persist-to", ".wrangler/state", "--test-scheduled"], { cwd, env, stdio: "inherit" });
  child.once("error", (error) => {
    console.error(`Could not start Wrangler. Run npm ci first: ${error.message}`);
    process.exitCode = 1;
  });
  child.once("exit", (code, signal) => {
    // User cancellation is not a failed test. Other abnormal endings should not look successful.
    process.exitCode = code ?? (signal === "SIGINT" ? 130 : signal === "SIGTERM" ? 143 : 1);
  });
}
