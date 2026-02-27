# Changelog

All notable changes to this project are documented in this file.

## [Unreleased]

### Added

- Comprehensive formatting model across new cards: `Layout`, `Nodes`, `Links`, `Labels`, `Colors`, and `Advanced`.
- Optional data roles for explicit node layering: `Source Layer` and `Target Layer`.
- Link shape controls with Bezier toggle, curvature, ribbon thickness scaling, and minimum ribbon height.
- Node layout controls for spacing, column distance, margins, canvas inset, minimum node height, and alignment.
- Label controls for font, inside/outside placement, value formatting, and background card styling.
- Repository open-source files: README, CONTRIBUTING, CODE_OF_CONDUCT, LICENSE, THIRD_PARTY_NOTICES, and .gitignore.
- Dynamic format-pane cards for per-node and per-link color editing.

### Changed

- Replaced default template visual implementation with a custom D3 Sankey renderer.
- Updated capabilities and formatting pane schema to support advanced visual configuration.
- Updated project metadata and manifest fields for packaging and public repository readiness.
- Link color behavior now defaults to target-node color when single-link mode is off.
- Single node/link color modes are now authoritative and override per-item color entries.
- Node identity handling now supports repeated labels across layers without selector collisions.

### Fixed

- Formatting dropdown definitions now include explicit display labels in capabilities/settings.
- Packaging metadata validation blockers resolved (description/support/project URLs populated).
- Fixed dynamic color persistence where color selections could revert immediately in Power BI.
- Fixed duplicate node/link color cross-assignment when names are reused in multiple flows.
- Fixed ribbon color mismatch cases where flows did not follow the configured node color.
