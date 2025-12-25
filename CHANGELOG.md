# Changelog

## [1.4.0] - 2025-12-08

### Added
- Candidate Pool ("候选股池"): Independent watchlist with separate tags and persistence.
- T-1 Data Mode: Toggle between Real-time and Historical (T-1) data in Portfolio Panel.

### Changed
- T-1 Logic: Implemented auto-rollover at 15:30 to show current day's close as T-1.
- History Fetching: Improved reliability for Candidate stocks.

## [1.3.3] - 2025-12-08

### Fixed
- Fixed T-1 pricing logic relative to previous close.
- Resolved type errors in PortfolioPanel.

## [1.3.2] - 2025-12-07

### Added
- Tag Management Dialog: New UI for managing stock and sector tags.
- Global Tag Removal: Ability to remove a tag from the global library, removing it from all associated items.
- Enhanced Portfolio & Sector Panels: Integrated tag management directly into the list view.
