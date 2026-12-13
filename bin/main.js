#!/usr/bin/env node
import { run, schemas, descriptions } from "../engine/index.js";
const [mode, data] = process.argv.slice(2);
if (mode === "mcp") {
  const { McpServer } = await import("@modelcontextprotocol/sdk/server/mcp.js");
  const { StdioServerTransport } =
    await import("@modelcontextprotocol/sdk/server/stdio.js");
  const server = new McpServer({ name: "open-terpene", version: "1.0.0" });
  for (const [name, schema] of Object.entries(schemas)) {
    server.registerTool(
      name,
      {
        description: descriptions[name],
        inputSchema: schema.shape,
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async (args) => {
        try {
          return {
            content: [{ type: "text", text: JSON.stringify(run(name, args)) }],
          };
        } catch (e) {
          return {
            isError: true,
            content: [{ type: "text", text: e.message }],
          };
        }
      },
    );
  }
  await server.connect(new StdioServerTransport());
} else if (!mode || mode === "--help")
  console.log(
    "open-terpene mcp | <tool> <JSON>\n" +
      JSON.stringify(descriptions, null, 2),
  );
else
  try {
    console.log(JSON.stringify(run(mode, JSON.parse(data || "{}")), null, 2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
