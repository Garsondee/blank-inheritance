// Run a program and always answer, never throw: { code, stdout, stderr }. A program that cannot start has code -1.
// Every source takes `run` so a test can hand it a stub in place of the real thing.
import { execFile } from "node:child_process";

export function run(cmd, args = [], { cwd, timeoutMs = 20_000, env } = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd, timeout: timeoutMs, windowsHide: true, maxBuffer: 64 * 1024 * 1024, env: env ? { ...process.env, ...env } : process.env }, (error, stdout, stderr) => {
      if (error && typeof error.code !== "number") resolve({ code: -1, stdout: String(stdout || ""), stderr: String(stderr || error.message) });
      else resolve({ code: error ? error.code : 0, stdout: String(stdout || ""), stderr: String(stderr || "") });
    });
  });
}
