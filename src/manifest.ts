import { access, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { z } from "zod";

// Names end up in label values and server names, so they must be valid for both.
const name = z
    .string()
    .regex(
        /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/,
        "lowercase letters, digits and '-', 1-63 chars, no leading or trailing '-'",
    );

// A Hetzner resource referenced by name or ID; resolved against the API at startup.
const ref = z.union([z.string().min(1), z.number().int().positive()]);

export const RESERVED_LABEL_PREFIX = "hcloud-snipe/";

export const candidate = z
    .string()
    .regex(/^[a-z0-9-]+@[a-z0-9-]+$/, "expected type@location, e.g. cax21@fsn1")
    .transform((value) => {
        const [type, location] = value.split("@") as [string, string];
        return { type, location };
    });

export type Candidate = z.output<typeof candidate>;

const server = z
    .strictObject({
        name: z
            .string()
            .includes("{n}", { message: "name template must contain {n}" })
            .default("{snipe}-{n}"),
        image: ref,
        ssh_keys: z.array(ref).default([]),
        user_data_file: z.string().min(1).optional(),
        /** Cloud-init passed inline, for callers that have no file (e.g. a hosted service). */
        user_data: z.string().min(1).optional(),
        labels: z
            .record(z.string(), z.string())
            .refine(
                (labels) =>
                    Object.keys(labels).every(
                        (key) => !key.startsWith(RESERVED_LABEL_PREFIX),
                    ),
                `label keys starting with ${RESERVED_LABEL_PREFIX} are reserved`,
            )
            .default({}),
        firewalls: z.array(ref).default([]),
        networks: z.array(ref).default([]),
        public_net: z
            .strictObject({
                enable_ipv4: z.boolean().default(true),
                enable_ipv6: z.boolean().default(true),
            })
            .default({ enable_ipv4: true, enable_ipv6: true }),
        placement_group: ref.optional(),
    })
    .refine(
        (s) => s.user_data === undefined || s.user_data_file === undefined,
        "set user_data or user_data_file, not both",
    );

const snipe = z.strictObject({
    name,
    count: z.number().int().min(1).default(1),
    target: z
        .array(candidate)
        .min(1)
        .refine(
            (target) =>
                new Set(target.map((c) => `${c.type}@${c.location}`)).size ===
                target.length,
            "target lists a Candidate more than once",
        ),
    server,
});

export type Snipe = z.output<typeof snipe>;

export const manifest = z.strictObject({
    $schema: z.string().optional(),
    name,
    poll_interval: z.number().min(1).default(5),
    snipes: z
        .array(snipe)
        .min(1)
        .refine(
            (snipes) =>
                new Set(snipes.map((s) => s.name)).size === snipes.length,
            "snipe names must be unique",
        ),
});

export type Manifest = z.output<typeof manifest>;

/** Parses a Manifest; user_data_file paths are resolved against `baseDir` and must exist. */
export async function parseManifest(
    raw: unknown,
    baseDir: string,
): Promise<Manifest> {
    const parsed = manifest.parse(raw);
    for (const s of parsed.snipes) {
        if (s.server.user_data_file === undefined) continue;
        s.server.user_data_file = resolve(baseDir, s.server.user_data_file);
        if (
            !(await access(s.server.user_data_file).then(
                () => true,
                () => false,
            ))
        ) {
            throw new Error(
                `snipe ${s.name}: user_data_file not found: ${s.server.user_data_file}`,
            );
        }
    }
    return parsed;
}

/** Parses a Manifest file; user_data_file paths are relative to the file. */
export async function loadManifest(path: string): Promise<Manifest> {
    return parseManifest(
        Bun.YAML.parse(await readFile(path, "utf8")),
        dirname(path),
    );
}
