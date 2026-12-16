import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";

export const CUSTOMER_ASSET_SCAN_CHILD_NODE_EXECUTABLE = "/opt/eper/node24/bin/node";
export const CUSTOMER_ASSET_SCAN_CHILD_NODE_VERSION = "v24.22.2";
export const CUSTOMER_ASSET_SCAN_CHILD_RUNTIME_PREFLIGHT_TIMEOUT_MS = 5_000;

const MAX_VERSION_OUTPUT_BYTES = 128;

/**
 * Verifies an absolute Node executable without inheriting the parent process
 * environment. This lower-level function accepts an executable path so the
 * behavior can be tested with disposable local executables. Production startup
 * uses assertCustomerAssetScanChildRuntimeReady(), which fixes the path/version.
 */
export async function assertNodeExecutableVersion(
  executable: string,
  expectedVersion: string,
  timeoutMs = CUSTOMER_ASSET_SCAN_CHILD_RUNTIME_PREFLIGHT_TIMEOUT_MS,
): Promise<void> {
  if (typeof executable !== "string" || !isAbsolute(executable) ||
      executable.length > 4096 || /[\u0000-\u001f\u007f]/.test(executable) ||
      typeof expectedVersion !== "string" || !/^v\d+\.\d+\.\d+$/.test(expectedVersion) ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 50 || timeoutMs > 30_000) {
    throw new Error("SCANNER_CHILD_RUNTIME_PREFLIGHT_CONFIGURATION_INVALID");
  }

  await new Promise<void>((resolve, reject) => {
    let child;
    try {
      child = spawn(executable, ["--version"], {
        env: {},
        stdio: ["ignore", "pipe", "ignore"],
        windowsHide: true,
      });
    } catch {
      reject(new Error("SCANNER_CHILD_RUNTIME_EXECUTABLE_UNAVAILABLE"));
      return;
    }

    let stdout = "";
    let stdoutBytes = 0;
    let spawnFailed = false;
    let stdoutFailed = false;
    let outputExceeded = false;
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.once("error", () => {
      spawnFailed = true;
    });

    child.stdout?.on("data", chunk => {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      stdoutBytes += buffer.length;
      if (stdoutBytes > MAX_VERSION_OUTPUT_BYTES) {
        outputExceeded = true;
        child.kill("SIGKILL");
        return;
      }
      stdout += buffer.toString("utf8");
    });

    child.stdout?.once("error", () => {
      stdoutFailed = true;
      child.kill("SIGKILL");
    });

    // Settle only after close, so a timed-out or invalid executable cannot
    // leave a running preflight child behind.
    child.once("close", (code, signal) => {
      clearTimeout(timer);

      if (spawnFailed) {
        reject(new Error("SCANNER_CHILD_RUNTIME_EXECUTABLE_UNAVAILABLE"));
      } else if (timedOut) {
        reject(new Error("SCANNER_CHILD_RUNTIME_PREFLIGHT_TIMEOUT"));
      } else if (stdoutFailed || outputExceeded) {
        reject(new Error("SCANNER_CHILD_RUNTIME_PREFLIGHT_OUTPUT_INVALID"));
      } else if (signal !== null || code !== 0) {
        reject(new Error("SCANNER_CHILD_RUNTIME_PREFLIGHT_FAILED"));
      } else if (stdout.trim() !== expectedVersion) {
        reject(new Error("SCANNER_CHILD_RUNTIME_VERSION_MISMATCH"));
      } else {
        resolve();
      }
    });
  });
}

/** Production entrypoint: executable and version are not runtime-configurable. */
export function assertCustomerAssetScanChildRuntimeReady(): Promise<void> {
  return assertNodeExecutableVersion(
    CUSTOMER_ASSET_SCAN_CHILD_NODE_EXECUTABLE,
    CUSTOMER_ASSET_SCAN_CHILD_NODE_VERSION,
    CUSTOMER_ASSET_SCAN_CHILD_RUNTIME_PREFLIGHT_TIMEOUT_MS,
  );
}
