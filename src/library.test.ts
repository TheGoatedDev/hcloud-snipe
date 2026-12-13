import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";

// Modules reachable from src/index.ts; they must run under Node too.
const LIBRARY = ["index", "run", "claim", "hcloud", "manifest", "validate"];

describe("library entry", () => {
    test("library modules call no Bun APIs at import or in shared code paths", async () => {
        for (const name of LIBRARY) {
            const source = await readFile(`src/${name}.ts`, "utf8");
            // loadManifest is CLI-only: it parses YAML, which Node has no built-in for.
            const uses = source
                .split("\n")
                .filter((line) => /\bBun\./.test(line))
                .filter((line) => !line.includes("Bun.YAML.parse"));
            expect({ name, uses }).toEqual({ name, uses: [] });
        }
    });

    test("exports what a hosted caller needs", async () => {
        const lib = await import("./index");
        for (const name of [
            "claim",
            "validate",
            "createHcloud",
            "orderable",
            "candidateKey",
            "manifest",
            "FatalError",
        ]) {
            expect(lib).toHaveProperty(name);
        }
    });
});
