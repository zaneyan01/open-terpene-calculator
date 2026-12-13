import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { schemas, descriptions, explain } from "../engine/index.js";
export function createServer(remote = false) {
  const server = new McpServer({ name: "open-terpene", version: "3.0.0" });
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
          if (
            remote &&
            (args.calls?.length > 30 ||
              args.calls?.some((x) => x.tool === "optimize") ||
              (name === "optimize" && args.rows.length > 20))
          )
            throw Error("Use local MCP for large optimization jobs");
          const detailed = explain(name, args);
          const json = JSON.stringify(detailed);
          if (json.length > 2000000) throw Error("Narrow the query");
          return {
            content: [{ type: "text", text: JSON.stringify(detailed.result) }],
            structuredContent: detailed,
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
  return server;
}
