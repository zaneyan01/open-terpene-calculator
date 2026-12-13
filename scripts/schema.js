import { schemas, descriptions } from "../engine/index.js";
import { z } from "zod";
import { mkdirSync, writeFileSync, copyFileSync } from "node:fs";
const tools = Object.entries(schemas).map(([name, schema]) => ({
  name,
  description: descriptions[name],
  inputSchema: z.toJSONSchema(schema, { io: "input" }),
}));
for (const dir of ["schemas", "public/schemas"]) {
  mkdirSync(dir, { recursive: true });
  for (const tool of tools)
    writeFileSync(
      dir + "/" + tool.name + ".json",
      JSON.stringify(tool.inputSchema, null, 2),
    );
  writeFileSync(dir + "/tools.json", JSON.stringify(tools, null, 2));
}
copyFileSync("engine/catalog.json", "public/materials.json");
for (const file of ["METHODS.md", "DATA.md"])
  copyFileSync(file, "public/" + file);
