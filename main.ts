// DealScout for black-friday-deal-finder-01 (Node 22, standard library only).
// The site is plain static files in app/ next to this file: index.html, one
// stylesheet, and three small ES modules (data, verdict rules, rendering).
// Nothing is fetched at runtime and nothing is built: a browser opens
// app/index.html and it just works, desktop or phone.
//
// This program hands the entry in. It copies app/ and screenshots/ from
// beside this file into the output directory and writes dossier.json there,
// using the vendored make.fun library (vendor/makefun-frontend.ts, copied
// from the kit unchanged). The grader runs it twice and expects both runs
// to write identical bytes; this program writes nothing else and reads
// nothing outside its own directory, so it does.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(out, { recursive: true });
cpSync(join(here, "app"), join(out, "app"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(here, "screenshots"))) {
  cpSync(join(here, "screenshots"), join(out, "screenshots"), {
    recursive: true,
  });
}

// Caps from the scorer: at most 4 screenshots of 256 KiB each, app/ at most
// 993 files and 16 MiB, and the dossier text at most 160 KiB.
writeFileSync(
  join(out, "dossier.json"),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
