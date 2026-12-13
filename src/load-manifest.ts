// CLI only: parses YAML with Bun's built-in parser, so it stays out of the library entry.
import { readFile } from "node:fs/promises";
import { dirname } from "node:path";
import { type Manifest, parseManifest } from "./manifest";

/** Parses a Manifest file; user_data_file paths are relative to the file. */
export async function loadManifest(path: string): Promise<Manifest> {
    return parseManifest(
        Bun.YAML.parse(await readFile(path, "utf8")),
        dirname(path),
    );
}
