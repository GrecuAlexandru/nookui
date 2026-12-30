import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = (file) => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const json = (file) => JSON.parse(read(file));
const repository = "GrecuAlexandru/nookui";
const github = json("registry.json");
const { items } = json("r/registry.json");
const catalog = read("CATALOG.md");
const names = new Set(items.map((item) => item.name));
const files = new Set();
assert(names.has("foundation"));
assert.equal(names.size, items.length, "Duplicate item");
assert.equal(github.items.length, items.length);

for (const [i, item] of items.entries()) {
  const { name, registryDependencies, ...metadata } = item;
  assert.match(name, /^[a-z][a-z0-9-]*$/);
  assert(
    catalog.includes(`](r/${name}.json)`),
    "Missing catalog entry: " + name,
  );
  const addresses = registryDependencies.map((ref) => {
    assert(ref.startsWith("@nookui/") && names.has(ref.slice(8)), ref);
    return repository + "/" + ref.slice(8);
  });
  assert.deepEqual(
    github.items[i],
    {
      ...metadata,
      name,
      registryDependencies: addresses,
    },
    name,
  );
  const { $schema, files: sources, ...entry } = json("r/" + name + ".json");
  assert.equal($schema, "https://ui.shadcn.com/schema/registry-item.json");
  assert.deepEqual(
    { ...entry, files: sources.map(({ content, ...file }) => file) },
    item,
    name,
  );
  assert(sources.length > 0);
  for (const { path, target, content } of sources) {
    assert.match(
      path,
      /^registry\/(foundation|(primitives|components|blocks)\/[a-z0-9-]+)\/[a-z0-9-]+\.(tsx?|(?:module\.)?css)$/,
    );
    assert(!files.has(path), "Duplicate file: " + path);
    files.add(path);
    assert.equal(target, path.replace("registry/", "@components/nookui/"));
    assert.equal(read(path), content, "Source mismatch: " + path);
  }
}

// Stale files must disappear when items are removed or renamed.
function inventory(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = dir + "/" + entry.name;
    assert(!entry.isSymbolicLink(), path);
    return entry.isDirectory() ? inventory(path) : [path];
  });
}
assert.deepEqual(new Set(inventory("registry")), files);
assert.deepEqual(
  new Set(inventory("r")),
  new Set([
    "r/registry.json",
    ...items.map(({ name }) => "r/" + name + ".json"),
  ]),
);
console.log(`Verified ${items.length} entries and ${files.size} source files.`);
