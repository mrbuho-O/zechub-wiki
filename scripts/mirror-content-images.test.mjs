import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkLocalImages, imageUrlsIn } from "./mirror-content-images.mjs";

test("local references stay separate from downloads", () => {
  const local = new Set();
  const markdown = [
    '![roadmap](/content-images/quantum-safe-roadmap.webp "Roadmap")',
    '<img src="/content-images/wallets/Laurel%2Dicon.webp?v=2#logo">',
    "![external](https://example.org/content-images/other.webp)",
    "![relative](assets/source.png)",
  ].join("\n");
  const remote = imageUrlsIn(markdown, "site/Zcash_Tech/Page.md", local);
  assert.deepEqual([...local], ["quantum-safe-roadmap.webp", "wallets/Laurel-icon.webp"]);
  assert.deepEqual([...remote], ["https://raw.githubusercontent.com/ZecHub/zechub/main/site/Zcash_Tech/assets/source.png"]);
});

test("a missing file fails the check even if a directory has its name", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "mirror-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const pages = new Map([["wallets/Laurel.webp", "site/Wallets.md"]]);
  await mkdir(join(dir, "wallets"));
  assert.equal(await checkLocalImages(pages, dir), false);
  await writeFile(join(dir, "wallets", "Laurel.webp"), "");
  assert.equal(await checkLocalImages(pages, dir), true);
  assert.equal(await checkLocalImages(new Map([["wallets", "site/Wallets.md"]]), dir), false);
});
