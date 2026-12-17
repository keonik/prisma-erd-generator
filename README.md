# Prisma Entity Relationship Diagram Generator

<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->
[![All Contributors](https://img.shields.io/badge/all_contributors-25-orange.svg?style=flat-square)](#contributors-)
<!-- ALL-CONTRIBUTORS-BADGE:END -->

Prisma generator to create an ER Diagram every time you generate your prisma client.

> Like this tool? [@Skn0tt](https://github.com/Skn0tt) started this effort with his [web app ER diagram generator](https://prisma-erd.simonknott.de/)

Rendering an image (`.svg`, `.png`, `.pdf`) shells out to the mermaid CLI, which brings a headless Chromium with it. That's an **optional** peer dependency, so pick the install that matches your output:

```bash
# images — svg (the default), png, pdf
npm i -D prisma-erd-generator @mermaid-js/mermaid-cli puppeteer

# text only — md, mmd (no browser, no Chromium download)
npm i -D prisma-erd-generator
```

Add to your `schema.prisma`

```prisma
generator erd {
  provider = "prisma-erd-generator"
}
```

Run the generator

```bash
npx prisma generate
```

![Example ER Diagram](https://raw.githubusercontent.com/keonik/prisma-erd-generator/main/ERD.svg)

## Versions

-   Prisma >=5 use 3.x.x / 2.x.x
-   Prisma = 4 use 1.x.x
-   Prisma <4 use 0.11.x

### Upgrading to 3.x

`@mermaid-js/mermaid-cli` is no longer a hard dependency. Nothing else changed — but if you output an image and relied on it being installed for you, add it explicitly:

```bash
npm i -D @mermaid-js/mermaid-cli puppeteer
```

If you output `.md` or `.mmd`, you can now drop both and skip the Chromium download entirely.

## Options

Additional configuration

### Output

Change output type and location

Usage

```prisma
generator erd {
  provider = "prisma-erd-generator"
  output = "../ERD.svg"
}
```

Extensions

| Extension | Needs `@mermaid-js/mermaid-cli` |
| --- | --- |
| `svg` (default: `./prisma/ERD.svg`) | yes |
| `png` | yes |
| `pdf` | yes |
| `md` — mermaid in a fenced code block | no |
| `mmd` — bare mermaid | no |

### Renderer

Which engine draws the diagram. Defaults to `mermaid`.

```prisma
generator erd {
  provider = "prisma-erd-generator"
  output   = "../ERD.svg"
  renderer = "graphviz"
}
```

| Renderer | Extensions | Needs | Notes |
| --- | --- | --- | --- |
| `mermaid` (default) | `svg` `png` `pdf` `md` `mmd` | `@mermaid-js/mermaid-cli` for images (~470 MB, bundles Chromium) | crow's-foot ER notation |
| `graphviz` | `svg` `dot` | `@hpcc-js/wasm-graphviz` (~2 MB, no browser) | plainer diagram, no ER notation |
| `mermaid-v13` | `svg` `png` `md` `mmd` | `mermaid@v13-beta` (~35 MB) and, for `png`, `@resvg/resvg-js` (~3 MB). No browser | crow's-foot ER notation, beta engine, no `pdf` |
| `eel` | `svg` `png` `excalidraw` `md` `mmd` | the [`eel`](https://github.com/keonik/eel) binary (~3 MB; `npm i -D @keonik/eel`, `cargo install eel` or a release download; lookup order: `eelPath`, `EEL_PATH`, installed `@keonik/eel`, `PATH`). No browser, no Node engine | crow's-foot ER notation, its own layout, no `pdf` |

`graphviz` exists for anyone who wants an image without a browser. Mermaid lays out with `getBBox()`, which needs a real DOM — that is why the mermaid CLI ships Chromium. Graphviz does its own layout in WebAssembly, so it works the same in a slim container or a CI job with nothing installed:

```bash
npm i -D @hpcc-js/wasm-graphviz
```

The trade is that Graphviz has no crow's-foot notation, so cardinality shows up in the arrowheads and the relation label rather than in ER symbols. `mermaidConfig` and `puppeteerConfig` do not apply to it. Raster output stays mermaid-only, since rasterising would mean bringing back the browser this renderer exists to avoid.

#### `mermaid-v13`

Mermaid's own layout and crow's-foot notation without a browser. Mermaid v13 ships a DOM-free engine with its own font metrics, so it lays out in plain Node. Install it where the generator can resolve it:

```bash
npm i -D mermaid@v13-beta --save-exact
npm i -D @resvg/resvg-js   # only for png output
```

```prisma
generator erd {
  provider = "prisma-erd-generator"
  output   = "../ERD.png"
  renderer = "mermaid-v13"
  theme    = "forest"
}
```

On the 148-entity cal.com schema the generator reports about 0.23 s for the SVG and 1.4 s for the PNG, with no Chromium download. `theme`, `mermaidConfig` (including `themeVariables` and `er.layoutDirection`) and every diagram option carry over; `puppeteerConfig` and `mmdcPath` do not apply. Config keys v13 does not know are ignored without an error, so a v12-only setting can silently do nothing.

- **Beta.** v13 is published under the `v13-beta` npm tag and its API can change between builds, so pin an exact version. Its layout is similar to v12's but not identical, so a diagram will not match one drawn by `mermaid`.
- **No PDF.** Use `mermaid` for that.
- **One `mermaid` per install.** Mermaid 12 needs a browser, so the generator refuses it and tells you how to install 13. `@mermaid-js/mermaid-cli` uses its own copy, so both can live in one project; check `npm ls mermaid` if the generator reports an old version.
- **SVG is flattened.** v13 styles its SVG with CSS variables, which browsers resolve and librsvg, Inkscape and ImageMagick do not. The generator resolves them into plain attributes, so the SVG looks the same in a browser and renders everywhere else.
- **PNG** is drawn by resvg at 2x, scaled down so a very large diagram stays under about 50 megapixels, on the diagram's own background colour (so `dark` is dark, not white-on-white). Text uses two bundled fonts, Arimo and Noto Emoji (about 2.5 MB, SIL OFL), not your system fonts; scanning system fonts is what makes resvg take tens of seconds on a large diagram. A custom `fontFamily` in `mermaidConfig` therefore applies to SVG but not PNG.

#### `eel`

The same Mermaid diagram text, drawn by [eel](https://github.com/keonik/eel): one ~3 MB native binary with its own layout, edge routing and PNG encoder. There is no browser or Node engine. Install it with `npm i -D @keonik/eel` (a small wrapper that downloads the native binary; the generator resolves the installed package, so that is the whole setup), `cargo install eel`, or download a build from the [releases](https://github.com/keonik/eel/releases) (Linux, macOS, Windows) and put it on your `PATH`:

```prisma
generator erd {
  provider    = "prisma-erd-generator"
  output      = "../ERD.svg"
  renderer    = "eel"
  theme       = "forest"
  # eelPath = "/path/to/eel"   # overrides the lookup: eelPath, EEL_PATH, installed @keonik/eel, then PATH
  # eelFast = "true"               # quicker layout for very large schemas
}
```

On the 8 real schemas in eel's benchmark, SVG takes 8 to 135 ms and 3 to 5 MB of memory, against 0.7 to 2.3 s and 650 MB to 1 GB for `mermaid`. It writes `excalidraw` too (name the output `ERD.excalidraw.svg` for eel 0.5.0's editable SVG), and every SVG carries its own layout so you can move a table by hand and feed it back.

- **Its own layout.** Boxes and routes are not the same as Mermaid's, so a diagram will not match one drawn by `mermaid` or `mermaid-v13`.
- **Fewer knobs.** `theme` (`default`, `forest`, `dark`, `neutral`) and every diagram option carry over. `mermaidConfig`, `puppeteerConfig` and `mmdcPath` do not apply.
- **No PDF.** Use `mermaid` for that.

Every other option — `tableOnly`, `ignoreEnums`, `ignoreViews`, `ignorePattern`, `usePrismaNames`, `showIndexes`, `includeComments`, `sortFields`, `disableEmoji` — works the same on both.

### Theme

Theme selection

Usage

```prisma
generator erd {
  provider = "prisma-erd-generator"
  theme = "forest"
}
```

Options

-   default (default)
-   forest
-   dark
-   neutral

This option does not accept environment variables or other dynamic values. If you want to change the theme dynamically, you can use the `theme` option in the `mermaidConfig` option. See [Mermaid Configuration](#mermaid-configuration) for more information.

### mmdcPath

To render an image you must have `mmdc` installed — it ships with the optional `@mermaid-js/mermaid-cli` peer dependency. By default the generator searches for an existing binary file at `/node_modules/.bin`. If it fails to find that binary it will run `find ../.. -name mmdc` to search through your folder for a `mmdc` binary. If you are using a different package manager or have a different location for your binary files, you can specify the path to the binary file.

```prisma
generator erd {
  provider = "prisma-erd-generator"
  theme = "forest"
  mmdcPath = "node_modules/.bin"
}
```

#### Use with yarn 3+

Yarn 3+ doesn't create a `node_modules/.bin` directory for scripts when using the `pnp` or `pnpm` nodeLinkers ([see yarn documentation here](https://yarnpkg.com/migration/pnp#what-to-look-for)). It instead makes scripts available directly from the package.json file using `yarn <script_name>`, which means that there won't be an `mmdc` file created at all. This issue can be solved by creating your own shell script named `mmdc` inside your project's files that runs `yarn mmdc` (note: this shell script does not need to be added to your package.json file's scripts section - prisma-erd-generatr will access this script directly).

An example `mmdc` script:

```sh
#!/bin/bash

# $@ passes the parameters that this mmdc script was run with along to the mermaid cli
yarn mmdc $@

```

Make this `mmdc` script executable by using the command `chmod +x mmdc`, then set the `mmdcPath` option to point to the directory where the `mmdc` file you've just created is stored.

### Disabled

You won't always need to generate a new ERD. For instance, when you are building your docker containers you often run `prisma generate` and if this generator is included, odds are you aren't relying on an updated ERD inside your docker container. It also adds additional space to the container because of dependencies such as puppeteer. There are two ways to disable this ERD generator.

1. Via environment variable

```bash
DISABLE_ERD=true
```

2. Via configuration

```prisma
generator erd {
  provider = "prisma-erd-generator"
  disabled = true
}
```

Another option used is to remove the generator lines from your schema before installing dependencies and running the `prisma generate` command. I have used `sed` to remove the lines the generator is located on in my `schema.prisma` file to do so. Here is an example of the ERD generator being removed on lines 5-9 in a dockerfile.

```dockerfile
# remove and replace unnecessary generators (erd generator)
# Deletes lines 5-9 from prisma/schema.prisma
RUN sed -i '5,9d' prisma/schema.prisma
```

### Debugging

If you have issues with generating or outputting an ERD as expected, you may benefit from seeing output of the steps to making your ERD. Enable debugging by either adding the following environment variable

```bash
ERD_DEBUG=true
```

or adding in the debug configuration key set to `true`

```prisma
generator erd {
  provider = "prisma-erd-generator"
  erdDebug = true
}
```

and re-running `prisma generate`. You should see a directory and files created labeling the steps to create an ER diagram under `prisma/debug`.

Please use these files as part of opening an issue if you run into problems.

### Table only mode

Table mode only draws your models and skips the attributes and columns associated with your table. This feature is helpful for when you have lots of table columns and they are less helpful than seeing the tables and their relationships

```prisma
generator erd {
  provider = "prisma-erd-generator"
  tableOnly = true
}
```

### Ignore enums

If you enable this option, enum entities will be hidden.
This is useful if you want to reduce the number of entities and focus on the tables and their columns and relationships.

```prisma
generator erd {
  provider = "prisma-erd-generator"
  ignoreEnums = true
}
```

### Ignore views

If you enable this option, view entities will be hidden.
This is useful if you want to reduce the number of entities and focus on the tables without displaying all the views.

```prisma
generator erd {
  provider = "prisma-erd-generator"
  ignoreViews = true
}
```

### Ignore specific tables by pattern

Hide specific models from the ERD using pattern matching. Useful for excluding system tables, temporary tables, or any models you don't want in the diagram.

**Supports:**

- Exact names: `"Session"` matches only `Session`
- Wildcards: `"sys_*"` matches `sys_logs`, `sys_audit`, etc.
- Single char: `"temp_?"` matches `temp_1`, `temp_a`, etc.
- Multiple patterns: Comma-separated list

```prisma
generator erd {
  provider      = "prisma-erd-generator"
  ignorePattern = "sys_*,Internal*,Session,_*"
}
```

**Example use cases:**

- `"sys_*"` - Hide all system tables (`sys_logs`, `sys_audit`)
- `"_*"` - Hide Prisma internal tables (`_prisma_migrations`)
- `"temp_*,cache_*"` - Hide temporary and cache tables
- `"Session,Token"` - Hide specific tables by exact name

### Include relation from field

By default this module skips relation fields in the result diagram. For example fields `userId` and `productId` will not be generated from this prisma schema.

```prisma
model User {
  id            String         @id
  email         String
  favoriteProducts  FavoriteProducts[]
}


model Product {
  id              String        @id
  title           String
  inFavorites  FavoriteProducts[]
}

model FavoriteProducts {
  userId      String
  user        User    @relation(fields: [userId], references: [id])
  productId   String
  product     Product @relation(fields: [productId], references: [id])

  @@id([userId, productId])
}

```

It can be useful to show them when working with RDBMS. To show them use `includeRelationFromFields = true`

```prisma
generator erd {
  provider = "prisma-erd-generator"
  includeRelationFromFields = true
}
```

### Sort fields

Sort the fields inside each generated model alphabetically. This is disabled by default, so existing diagrams keep their current field order unless you opt in.

```prisma
generator erd {
  provider   = "prisma-erd-generator"
  sortFields = true
}
```

### Include schema comments

Render `///` documentation comments from your schema as mermaid attribute comments. Disabled by default.

```prisma
generator erd {
  provider        = "prisma-erd-generator"
  includeComments = true
}
```

```prisma
model Article {
  /// Primary key
  id    String  @id
  /// Page title
  title String
  /// Page body
  body  String?
}
```

```mermaid
erDiagram
  "Article" {
    String id "🗝️ Primary key"
    String title "Page title"
    String body "❓ Page body"
  }
```

Only `///` comments are available — plain `//` comments are dropped by Prisma before the generator runs. Comments share the attribute slot with the primary key and nullable sigils, and are flattened to a single line with `"` replaced by `'` so mermaid can parse them.

### Use Prisma names instead of database names

By default, models and fields carrying `@@map` / `@map` are drawn with their **database** names. Set `usePrismaNames` to draw the names as they appear in your schema instead.

```prisma
generator erd {
  provider       = "prisma-erd-generator"
  usePrismaNames = true
}
```

```prisma
model User {
  id       Int    @id
  nickName String @map("nick_name")

  @@map("users")
}
```

| `usePrismaNames` | Entity  | Field      |
| ---------------- | ------- | ---------- |
| `false` (default) | `users` | `nick_name` |
| `true`            | `User`  | `nickName`  |

This applies to models, composite types, enums, and fields.

### Show indexes

Mark indexed columns so you can tell at a glance which fields a query can filter on cheaply. Disabled by default.

```prisma
generator erd {
  provider    = "prisma-erd-generator"
  showIndexes = true
}
```

```prisma
model User {
  id        Int    @id
  email     String @unique
  firstName String
  lastName  String
  tenantId  Int

  @@unique([firstName, lastName])
  @@index([tenantId])
}
```

```mermaid
erDiagram
  "User" {
    Int id "🗝️"
    String email "🔒"
    String firstName "🔍"
    String lastName "🔍"
    Int tenantId "🔍"
  }
```

| Marker | With `disableEmoji` | Meaning |
| --- | --- | --- |
| `🔒` | `UK` | the column is unique on its own (`@unique`) |
| `🔍` | `IDX` | the column takes part in an index (`@@index`, or a `@@unique` composite) |

Prisma strips `@@index` before handing the model to a generator, so it is read back out of the schema file. Composite index **order** is not shown — a column is either covered or it isn't.

Markers share the attribute slot with the primary key, nullable and `includeComments` text, so a field can carry several at once.

### Disable emoji output

The emoji output for primary keys (`🗝️`) and nullable fields (`❓`) can be disabled, restoring the older values of `PK` and `nullable`, respectively.

```prisma
generator erd {
  provider     = "prisma-erd-generator"
  disableEmoji = true
}
```

### Mermaid configuration

Overriding the default mermaid configuration may be necessary to represent your schema in the best way possible. There is an example mermaid config [here](./example-mermaid-config.js) that you can use as a starting point. In the example JavaScript file, types are referenced to view all available options. You can also view them [here](https://github.com/mermaid-js/mermaid/blob/master/packages/mermaid/src/defaultConfig.ts). The most common use cases for needing to overwrite mermaid configuration is for theming and default sizing of the ERD.

```prisma
generator erd {
  provider = "prisma-erd-generator"
  mermaidConfig = "mermaidConfig.json"
}
```

#### SVG text and `htmlLabels`

Since 3.1.0 the generator sets `htmlLabels: false`. Mermaid otherwise puts every label inside a `<foreignObject>`, which embeds HTML in the SVG — browsers render it, but Inkscape, librsvg and ImageMagick ignore it and draw a diagram of empty boxes. Plain `<text>` looks the same in a browser and opens correctly everywhere else.

If you need the old HTML labels back:

```js
module.exports = { htmlLabels: true }
```

Note this option only works at the top level. Mermaid deprecated the per-diagram variants, so `{ er: { htmlLabels: ... } }` is silently ignored.

### Puppeteer configuration

If you want to change the configuration of Puppeteer, create a [Puppeteer config file (JSON)](https://pptr.dev/guides/configuration#configuration-files) and pass the file path to the generator.

```prisma
generator erd {
  provider = "prisma-erd-generator"
  puppeteerConfig = "../puppeteerConfig.json"
}
```

## Issues

Because this package relies on [mermaid js](https://mermaid.js.org/) and [puppeteer](https://pptr.dev/) issues often are opened that relate to those libraries causing issues between different versions of Node.js and your operating system. As a fallback, if you are one of those people not able to generate an ERD using this generator, try running the generator to output a markdown file `.md` first. Trying to generate a markdown file doesn't run into puppeteer to represent the contents of a mermaid drawing in a browser and often will succeed. This will help get you a functioning ERD while troubleshooting why puppeteer is not working for your machine. Please open an issue if you have any problems or suggestions.

### ARM64 users

**This is no longer necessary on macOS.** Puppeteer historically shipped no arm64 Chromium ([puppeteer#7740](https://github.com/puppeteer/puppeteer/issues/7740)), so Apple Silicon users had to supply their own. Current puppeteer downloads an arm64 build itself, and the generator needs no configuration.

If you do have `chromium` on your `PATH`, the generator will still prefer it over the one puppeteer manages. Not having one is fine and is no longer reported as a problem.

<details>
<summary>Using a system Chromium on macOS anyway</summary>

```bash
brew install --cask --no-quarantine chromium
which chromium
```

</details>

**Other Operating Systems:**

This can be fixed by either:

-   Setting the `executablePath` property in your puppeteer config file to the file path of the Chromium executable on your system.
-   Setting the following global variables on your system
    ```
    PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
    PUPPETEER_EXECUTABLE_PATH=path_to_your_chromium
    ```

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=keonik/prisma-erd-generator&type=Date)](https://star-history.com/#keonik/prisma-erd-generator&Date)

## Contributors ✨

Thanks goes to these wonderful people ([emoji key](https://allcontributors.org/docs/en/emoji-key)):

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/keonik"><img src="https://avatars.githubusercontent.com/u/46365891?v=4?s=100" width="100px;" alt="John Fay"/><br /><sub><b>John Fay</b></sub></a><br /><a href="#maintenance-keonik" title="Maintenance">🚧</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=keonik" title="Code">💻</a> <a href="#ideas-keonik" title="Ideas, Planning, & Feedback">🤔</a> <a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Akeonik" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://jonas-strassel.de/"><img src="https://avatars.githubusercontent.com/u/4662748?v=4?s=100" width="100px;" alt="Jonas Strassel"/><br /><sub><b>Jonas Strassel</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Aboredland" title="Bug reports">🐛</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=boredland" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://heystevegray.dev/"><img src="https://avatars.githubusercontent.com/u/66500112?v=4?s=100" width="100px;" alt="Steve Gray"/><br /><sub><b>Steve Gray</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=heystevegray" title="Code">💻</a> <a href="#ideas-heystevegray" title="Ideas, Planning, & Feedback">🤔</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://blog.trailimage.com/"><img src="https://avatars.githubusercontent.com/u/6289308?v=4?s=100" width="100px;" alt="Jason Abbott"/><br /><sub><b>Jason Abbott</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3AJason-Abbott" title="Bug reports">🐛</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=Jason-Abbott" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://bradbit.com/"><img src="https://avatars.githubusercontent.com/u/20225909?v=4?s=100" width="100px;" alt="Manuel Maute"/><br /><sub><b>Manuel Maute</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Ajsbrain" title="Bug reports">🐛</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=jsbrain" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://homerjam.es/"><img src="https://avatars.githubusercontent.com/u/1055769?v=4?s=100" width="100px;" alt="James Homer"/><br /><sub><b>James Homer</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=homerjam" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://janpiotrowski.de"><img src="https://avatars.githubusercontent.com/u/183673?v=4?s=100" width="100px;" alt="Jan Piotrowski"/><br /><sub><b>Jan Piotrowski</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Ajanpio" title="Bug reports">🐛</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=janpio" title="Code">💻</a> <a href="https://github.com/keonik/prisma-erd-generator/pulls?q=is%3Apr+reviewed-by%3Ajanpio" title="Reviewed Pull Requests">👀</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://lukevers.com/"><img src="https://avatars.githubusercontent.com/u/1558388?v=4?s=100" width="100px;" alt="Luke Evers"/><br /><sub><b>Luke Evers</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=lukevers" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/ripry"><img src="https://avatars.githubusercontent.com/u/59201481?v=4?s=100" width="100px;" alt="rikuyam"/><br /><sub><b>rikuyam</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=ripry" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/francismanansala"><img src="https://avatars.githubusercontent.com/u/10519099?v=4?s=100" width="100px;" alt="Francis Manansala"/><br /><sub><b>Francis Manansala</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Afrancismanansala" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/Vitalii4as"><img src="https://avatars.githubusercontent.com/u/71256742?v=4?s=100" width="100px;" alt="Vitalii Yarmus"/><br /><sub><b>Vitalii Yarmus</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=Vitalii4as" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/balzafin"><img src="https://avatars.githubusercontent.com/u/4311269?v=4?s=100" width="100px;" alt="Petri Julkunen"/><br /><sub><b>Petri Julkunen</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Abalzafin" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/dznbk"><img src="https://avatars.githubusercontent.com/u/46421953?v=4?s=100" width="100px;" alt="D-PONTARO"/><br /><sub><b>D-PONTARO</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=dznbk" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/stephenramthun"><img src="https://avatars.githubusercontent.com/u/4243438?v=4?s=100" width="100px;" alt="Stephen Ramthun"/><br /><sub><b>Stephen Ramthun</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=stephenramthun" title="Documentation">📖</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://www.chintristan.io/"><img src="https://avatars.githubusercontent.com/u/23557893?v=4?s=100" width="100px;" alt="Tristan Chin"/><br /><sub><b>Tristan Chin</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=maxijonson" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/bcanfield"><img src="https://avatars.githubusercontent.com/u/12603953?v=4?s=100" width="100px;" alt="Brandin Canfield"/><br /><sub><b>Brandin Canfield</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=bcanfield" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://scrapbox.io/mrsekut-p/"><img src="https://avatars.githubusercontent.com/u/24796587?v=4?s=100" width="100px;" alt="kota marusue"/><br /><sub><b>kota marusue</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=mrsekut" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/shiralwz"><img src="https://avatars.githubusercontent.com/u/6162142?v=4?s=100" width="100px;" alt="Lucia"/><br /><sub><b>Lucia</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Ashiralwz" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/halostatue"><img src="https://avatars.githubusercontent.com/u/11361?v=4?s=100" width="100px;" alt="Austin Ziegler"/><br /><sub><b>Austin Ziegler</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=halostatue" title="Code">💻</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/dawnmist"><img src="https://avatars.githubusercontent.com/u/5810277?v=4?s=100" width="100px;" alt="Janeene Beeforth"/><br /><sub><b>Janeene Beeforth</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=dawnmist" title="Documentation">📖</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/RedEagle-dh"><img src="https://avatars.githubusercontent.com/u/74351972?v=4?s=100" width="100px;" alt="RedEagle"/><br /><sub><b>RedEagle</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=RedEagle-dh" title="Documentation">📖</a></td>
    </tr>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://fabs.dev"><img src="https://avatars.githubusercontent.com/u/16561284?v=4?s=100" width="100px;" alt="Ian Fabs"/><br /><sub><b>Ian Fabs</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=ianfabs" title="Code">💻</a> <a href="https://github.com/keonik/prisma-erd-generator/issues?q=author%3Aianfabs" title="Bug reports">🐛</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://grmlfolio.vercel.app/"><img src="https://avatars.githubusercontent.com/u/209283286?v=4?s=100" width="100px;" alt="grMLEqomlkkU5Eeinz4brIrOVCUCkJuN"/><br /><sub><b>grMLEqomlkkU5Eeinz4brIrOVCUCkJuN</b></sub></a><br /><a href="#platform-grMLEqomlkkU5Eeinz4brIrOVCUCkJuN" title="Packaging/porting to new platform">📦</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=grMLEqomlkkU5Eeinz4brIrOVCUCkJuN" title="Code">💻</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=grMLEqomlkkU5Eeinz4brIrOVCUCkJuN" title="Tests">⚠️</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://grmlfolio.vercel.app/"><img src="https://avatars.githubusercontent.com/u/209283286?v=4?s=100" width="100px;" alt="grMLEqomlkkU5Eeinz4brIrOVCUCkJuN"/><br /><sub><b>grMLEqomlkkU5Eeinz4brIrOVCUCkJuN</b></sub></a><br /><a href="#platform-grMLEqomlkkU5Eeinz4brIrOVCUCkJuN" title="Packaging/porting to new platform">📦</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=grMLEqomlkkU5Eeinz4brIrOVCUCkJuN" title="Code">💻</a> <a href="https://github.com/keonik/prisma-erd-generator/commits?author=grMLEqomlkkU5Eeinz4brIrOVCUCkJuN" title="Tests">⚠️</a></td>
      <td align="center" valign="top" width="14.28%"><a href="https://www.anubhabx.me/"><img src="https://avatars.githubusercontent.com/u/84611567?v=4?s=100" width="100px;" alt="Anubhab Debnath"/><br /><sub><b>Anubhab Debnath</b></sub></a><br /><a href="https://github.com/keonik/prisma-erd-generator/commits?author=anubhabx" title="Code">💻</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

This project follows the [all-contributors](https://github.com/all-contributors/all-contributors) specification. Contributions of any kind welcome!
