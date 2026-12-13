#!/usr/bin/env node
import { explain, run, schemas, descriptions } from "../engine/index.js";
const [mode, data] = process.argv.slice(2);
if (mode === "mcp") {
  const { createServer } = await import("./server.js");
  const { StdioServerTransport } =
    await import("@modelcontextprotocol/sdk/server/stdio.js");
  const server = createServer();
  await server.connect(new StdioServerTransport());
} else if (!mode || mode === "--help")
  console.log(
    "open-terpene mcp | <tool> <JSON>\n" +
      JSON.stringify(descriptions, null, 2),
  );
else
  try {
    console.log(
      JSON.stringify(
        (process.argv.includes("--explain") ? explain : run)(
          mode,
          JSON.parse(data || "{}"),
        ),
        null,
        2,
      ),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
