# PowerBI Sankey

Custom Power BI visual that renders Sankey flows with D3-style ribbons, node bars, and configurable value labels.

## Features

- Bezier or linear ribbon paths
- Source/target/value flow model with optional explicit layering
- Full formatting-pane customization:
  - Layout:
    - node width
    - node spacing
    - column spacing
    - canvas inset
    - per-side margins
    - node alignment (Left, Center, Right, Justify)
    - layer enforcement toggle
  - Nodes:
    - minimum node height (overlap control)
    - corner radius
    - opacity
    - border width/opacity
    - single-color mode
  - Links:
    - opacity
    - bezier toggle
    - curvature
    - ribbon thickness scale
    - minimum ribbon height
    - single-color mode or color-by-target mode
  - Labels:
    - show/hide
    - font family and size
    - inside/outside position
    - decimal places
    - prefix/suffix
    - outside offset
    - background card styling
  - Colors:
    - visual background color
  - Advanced:
    - max label width
    - outside label reserve
- Palette-aware default colors using the Power BI host color palette

## Data Roles

Bind these fields in the visual:

- `Source` (Grouping)
- `Target` (Grouping)
- `Value` (Measure, numeric and positive)
- `Source Layer` (Optional Grouping)
- `Target Layer` (Optional Grouping)

Each row represents a flow from `Source -> Target` with weight `Value`.
When layering is enabled in format settings, `Source Layer` and `Target Layer` are used to place nodes in explicit columns.

## Formatting Cards

- `Layout`
- `Nodes`
- `Links`
- `Labels`
- `Colors`
- `Advanced`

## Local Development

### Prerequisites

- Node.js 18+
- npm
- Power BI Visuals Tools (`pbiviz`) via project scripts

### Install

```bash
npm install
```

### Run visual in dev mode

```bash
npm run start
```

### Lint

```bash
npm run lint
```

### Package

```bash
npm run package
```

## Project Structure

```text
src/
  visual.ts          # Data parsing, Sankey layout, SVG rendering
  settings.ts        # Formatting pane model
style/
  visual.less        # Visual styling
capabilities.json    # Data roles and data view mappings
pbiviz.json          # Visual manifest
```

## Publishing

1. Increment versions in `package.json` and `pbiviz.json`.
2. Run lint and packaging:
   - `npm run lint`
   - `npm run package`
3. Upload the generated `.pbiviz` artifact from `dist/`.

If packaging fails on Windows with a `pwsh` error, install PowerShell 7 (`pwsh`) or configure your environment so `pbiviz` can generate certificates.

## Contributing

Contributions are welcome. Please open an issue for bugs or feature requests before large changes.

- Bug reports: <https://github.com/JoshSantiagoKC/Sankey-PowerBI/issues>
- Pull requests: <https://github.com/JoshSantiagoKC/Sankey-PowerBI/pulls>

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT. See [LICENSE](./LICENSE).

## Icon Attribution

`sankey` icon by Gregor Cresnar from [Noun Project](https://thenounproject.com/browse/icons/term/sankey/) (CC BY 3.0).
See [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md).
