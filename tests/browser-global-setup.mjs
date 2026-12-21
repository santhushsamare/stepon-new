import { spawn } from "node:child_process";
import { setTimeout } from "node:timers/promises";

export default async function setup() {
  const server = spawn(process.execPath, ["tests/e2e-server.mjs"], { stdio: "ignore" });
  const exited = new Promise((resolve) => {
    server.once("exit", resolve);
    server.once("error", resolve);
  });
  async function stop() {
    if (server.exitCode === null) server.kill();
    await exited;
  }
  const url = `http://127.0.0.1:${process.env.E2E_PORT}/api/catalog`;
  for (let attempt = 0; attempt < 120; attempt++) {
    const response = await fetch(url).catch(() => null);
    if (response?.ok) {
      await response.body.cancel();
      return stop;
    }
    if (server.exitCode !== null) break;
    await setTimeout(250);
  }
  await stop();
  throw new Error("The isolated Stepon test server did not start.");
}
