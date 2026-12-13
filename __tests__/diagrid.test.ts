import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolveBinary, writeDiagrid } from "../src/renderers/diagrid";
import type { RenderContext } from "../types/renderer";

const tmpDir = path.join(__dirname, "tmp-diagrid");

const diagram = `erDiagram
  "users" {
    Int id PK "🗝️"
  }
  "Post" {
    Int id PK "🗝️"
  }
  "Post" }o--|| "users" : "author"
`;

const ctx = (output: string, config = {}, theme = "forest"): RenderContext => ({
  output,
  config: config as RenderContext["config"],
  tmpDir,
  debug: false,
  theme,
});

describe("diagrid renderer", () => {
  beforeEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    fs.mkdirSync(tmpDir, { recursive: true });
  });
  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    delete process.env.DIAGRID_PATH;
  });

  it("writes mermaid text without running the binary", () => {
    const md = path.join(tmpDir, "erd.md");
    writeDiagrid(diagram, ctx(md, { diagridPath: "/nonexistent" }));
    expect(fs.readFileSync(md, "utf8")).toBe(
      `\`\`\`mermaid\n${diagram}\`\`\`\n`
    );
  });

  it("prefers diagridPath, then DIAGRID_PATH, then PATH", () => {
    expect(resolveBinary(ctx("x.svg", { diagridPath: "/a" }))).toBe("/a");
    process.env.DIAGRID_PATH = "/b";
    expect(resolveBinary(ctx("x.svg"))).toBe("/b");
    delete process.env.DIAGRID_PATH;
    expect(resolveBinary(ctx("x.svg"))).toBe("diagrid");
  });

  it("explains how to install the binary when it is missing", () => {
    expect(() =>
      writeDiagrid(
        diagram,
        ctx(path.join(tmpDir, "erd.svg"), {
          diagridPath: path.join(tmpDir, "nope"),
        })
      )
    ).toThrow(/could not find the `diagrid` binary/);
  });

  it.skipIf(process.platform === "win32")(
    "passes the diagram, output, theme and fast flag to the binary",
    () => {
      const stub = path.join(tmpDir, "stub.sh");
      const log = path.join(tmpDir, "args.txt");
      fs.writeFileSync(
        stub,
        `#!/bin/sh\necho "$@" > "${log}"\ncp "$1" "$3"\n`,
        { mode: 0o755 }
      );
      const output = path.join(tmpDir, "erd.svg");
      writeDiagrid(
        diagram,
        ctx(output, { diagridPath: stub, diagridFast: "true" }, "dark")
      );
      const args = fs.readFileSync(log, "utf8");
      expect(args).toContain("-o " + output);
      expect(args).toContain("--theme dark");
      expect(args).toContain("--fast");
      expect(fs.readFileSync(output, "utf8")).toBe(diagram);
    }
  );

  it.skipIf(process.platform === "win32")(
    "surfaces the binary's own error text",
    () => {
      const stub = path.join(tmpDir, "fail.sh");
      fs.writeFileSync(stub, `#!/bin/sh\necho "bad input" >&2\nexit 1\n`, {
        mode: 0o755,
      });
      expect(() =>
        writeDiagrid(
          diagram,
          ctx(path.join(tmpDir, "erd.svg"), { diagridPath: stub })
        )
      ).toThrow(/with diagrid: bad input/);
    }
  );

  // end to end, only when a real binary is available
  const real = process.env.DIAGRID_PATH_FOR_TESTS;
  it.skipIf(!real)("draws an SVG and a PNG with the real binary", () => {
    for (const ext of ["svg", "png"]) {
      const output = path.join(tmpDir, `erd.${ext}`);
      writeDiagrid(diagram, ctx(output, { diagridPath: real }));
      expect(fs.statSync(output).size).toBeGreaterThan(500);
    }
    expect(fs.readFileSync(path.join(tmpDir, "erd.svg"), "utf8")).toContain(
      "<svg"
    );
  });
});
