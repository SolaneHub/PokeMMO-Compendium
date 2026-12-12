import fs from "node:fs";
import path from "node:path";

const ASSETS_DIR = path.resolve(process.cwd(), "dist/assets");
const MAX_NON_VENDOR_CHUNK_BYTES = 250 * 1024;
const MAX_TOTAL_JS_BYTES = 1100 * 1024;
const FORBIDDEN_ZOD_MARKERS = ["ZodError", "$ZodError", "unrecognized_keys"];

interface ChunkInfo {
  file: string;
  bytes: number;
  isVendor: boolean;
}

function formatKb(bytes: number): string {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function main(): void {
  if (!fs.existsSync(ASSETS_DIR)) {
    console.error(`Bundle directory not found: ${ASSETS_DIR}`);
    process.exit(1);
  }

  const jsFiles = fs
    .readdirSync(ASSETS_DIR)
    .filter((file) => file.endsWith(".js"));

  if (jsFiles.length === 0) {
    console.error(`No JS chunks found in ${ASSETS_DIR}`);
    process.exit(1);
  }

  const chunks: ChunkInfo[] = jsFiles
    .map((file) => {
      const fullPath = path.join(ASSETS_DIR, file);
      const { size } = fs.statSync(fullPath);
      return {
        file,
        bytes: size,
        isVendor: file.startsWith("vendor-"),
      };
    })
    .sort((a, b) => b.bytes - a.bytes);

  const totalBytes = chunks.reduce((sum, chunk) => sum + chunk.bytes, 0);

  console.log("Largest JS chunks (raw):");
  console.table(
    chunks.slice(0, 10).map((chunk) => ({
      chunk: chunk.file,
      type: chunk.isVendor ? "vendor" : "app",
      size: formatKb(chunk.bytes),
    }))
  );
  console.log(
    `Total JS size: ${formatKb(totalBytes)} (budget: ${formatKb(MAX_TOTAL_JS_BYTES)})`
  );

  const violations: string[] = [];

  for (const chunk of chunks) {
    if (!chunk.isVendor && chunk.bytes > MAX_NON_VENDOR_CHUNK_BYTES) {
      violations.push(
        `Non-vendor chunk "${chunk.file}" (${formatKb(chunk.bytes)}) exceeds ${formatKb(MAX_NON_VENDOR_CHUNK_BYTES)}`
      );
    }

    if (chunk.file.toLowerCase().includes("zod")) {
      violations.push(
        `Production bundle contains forbidden Zod chunk "${chunk.file}"`
      );
    }

    const content = fs.readFileSync(path.join(ASSETS_DIR, chunk.file), "utf8");
    const matchedMarker = FORBIDDEN_ZOD_MARKERS.find((marker) =>
      content.includes(marker)
    );
    if (matchedMarker) {
      violations.push(
        `Production chunk "${chunk.file}" contains Zod runtime artifact ("${matchedMarker}")`
      );
    }
  }

  if (totalBytes > MAX_TOTAL_JS_BYTES) {
    violations.push(
      `Total JS size (${formatKb(totalBytes)}) exceeds ${formatKb(MAX_TOTAL_JS_BYTES)}`
    );
  }

  if (violations.length > 0) {
    for (const violation of violations) {
      console.error(`ERROR: ${violation}`);
    }
    process.exit(1);
  }

  console.log("Bundle budget check passed.");
}

main();
