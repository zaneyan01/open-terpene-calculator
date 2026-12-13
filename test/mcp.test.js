import { test } from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
test("MCP SDK client over stdio", async () => {
  const c = new Client({ name: "lab-client", version: "1.0.0" });
  await c.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["bin/main.js", "mcp"],
    }),
  );
  try {
    assert.equal((await c.listTools()).tools.length, 27);
    for (let [name, args, key, value] of [
      ["batch", { amount: 100, unit: "mL", target: 5 }, "base", 95],
      [
        "adjust",
        { amount: 100, unit: "g", current: 12, target: 10 },
        "addBase",
        20,
      ],
      ["convert", { amount: 1, unit: "kg", to: "g" }, "amount", 1000],
      [
        "dose",
        { amount: 1000, unit: "L", density: 1, value: 5, mode: "ppm" },
        "stockG",
        5,
      ],
    ]) {
      const r = await c.callTool({ name, arguments: args });
      assert.equal(JSON.parse(r.content[0].text)[key], value);
    }
  } finally {
    await c.close();
  }
});
