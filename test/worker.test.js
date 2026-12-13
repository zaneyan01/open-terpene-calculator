import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker.js";
import { library } from "open-terpene-calculator/database";
import { readFileSync } from "node:fs";
function request(extra = {}, method = "POST", body = "{}") {
  return new Request("https://example.test/mcp", {
    method,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
      ...extra,
    },
    body: method === "POST" ? body : undefined,
  });
}
test("library snapshot includes a structure, identity, provenance and molar mass per compound", () => {
  const svg = readFileSync(
    new URL("../public/structures.svg", import.meta.url),
    "utf8",
  );
  for (const x of library) {
    assert.ok(
      svg.includes('id="c' + x.cid + '"') &&
        x.mw > 0 &&
        x.ikey &&
        x.reference.startsWith("https://") &&
        x.source.startsWith("https://"),
      x.name,
    );
  }
});
test("HTTP route only accepts POST, respects origin and limits payload", async () => {
  assert.equal((await worker.fetch(request({}, "GET"))).status, 405);
  assert.equal(
    (await worker.fetch(request({ origin: "https://other.test" }))).status,
    403,
  );
  assert.equal(
    (await worker.fetch(request({}, "POST", " ".repeat(131073)))).status,
    413,
  );
});
test("configured HTTP bearer authentication gates the MCP tools", async () => {
  const env = { MCP_TOKEN: "test-value" };
  assert.equal((await worker.fetch(request(), env)).status, 401);
  const resp = await worker.fetch(
    request(
      { authorization: "Bearer test-value" },
      "POST",
      JSON.stringify({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/list",
        params: {},
      }),
    ),
    env,
  );
  assert.equal(resp.status, 200);
  assert.equal((await resp.json()).result.tools.length, 27);
});
