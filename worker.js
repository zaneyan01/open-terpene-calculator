import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { createServer } from "./bin/server.js";
export default {
  async fetch(req, env = {}) {
    const url = new URL(req.url);
    if (url.pathname !== "/mcp")
      return new Response("Open Terpene · MCP endpoint /mcp");
    if (req.method !== "POST")
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    if (req.headers.has("origin") && req.headers.get("origin") !== url.origin)
      return new Response(null, { status: 403 });
    if (
      env.MCP_TOKEN &&
      req.headers.get("authorization") !== "Bearer " + env.MCP_TOKEN
    )
      return new Response(null, { status: 401 });
    if (Number(req.headers.get("content-length")) > 131072)
      return new Response(null, { status: 413 });
    const data = await req.text();
    if (data.length > 131072) return new Response(null, { status: 413 });
    try {
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });
      const server = createServer(true);
      await server.connect(transport);
      const response = await transport.handleRequest(
        new Request(req.url, {
          method: "POST",
          headers: req.headers,
          body: data,
        }),
      );
      await server.close();
      return response;
    } catch {
      return new Response("Invalid request", { status: 400 });
    }
  },
};
