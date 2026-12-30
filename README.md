# DevRadar

A simple place to find GitHub issues and keep track of the ones you want to work on.

DevRadar has two parts: an issue explorer that searches GitHub, and a personal tracker where you can save issues, add notes, and update your progress.

<p align="center">
  <img src="screenshot/devradar-desktop-1.png" alt="DevRadar desktop overview" width="100%">
</p>

## What it does

### Explore GitHub Issues

Search for open issues without having to browse through repositories manually.

- Search by keyword or repository (`owner/repo`).
- Filter by programming language.
- Filter by labels such as `good first issue`, `help wanted`, `bug`, and `documentation`.
- Show only issues without an assignee.
- Sort by recently updated, recently created, or most commented.
- View labels, comment counts, assignment status, and last updated time.
- Open an issue on GitHub or save it to My Radar.
- Load more results when needed.

### My Radar

Keep the issues you are interested in together and track what you have done with them.

- Add an issue manually or save it from the Explorer.
- Track its status: Saved, Reading Code, or PR Opened.
- Add and edit personal notes.
- Search by issue title, repository, or note.
- Filter by status and programming language.
- View counts for total, saved, reading, and PR-opened issues.
- Remove issues you no longer need.

Your saved issues stay in the browser using LocalStorage, even after you close and reopen the page.

## Screenshots

### Desktop

<p align="center">
  <img src="screenshot/devradar-desktop-2.png" width="49%" alt="DevRadar desktop view 2">
  <img src="screenshot/devradar-desktop-3.png" width="49%" alt="DevRadar desktop view 3">
</p>

<p align="center">
  <img src="screenshot/devradar-desktop-4.png" width="75%" alt="DevRadar desktop view 4">
</p>

### Mobile

<p align="center">
  <img src="screenshot/devradar-mobile-1.png" width="32%" alt="DevRadar mobile view 1">
  <img src="screenshot/devradar-mobile-2.png" width="32%" alt="DevRadar mobile view 2">
</p>

<p align="center">
  <img src="screenshot/devradar-mobile-3.png" width="32%" alt="DevRadar mobile view 3">
  <img src="screenshot/devradar-mobile-4.png" width="32%" alt="DevRadar mobile view 4">
</p>

## How it works

The Explorer uses GitHub's Issues Search API.

When a search is submitted, the selected filters are combined into a GitHub search query. JavaScript builds the request URL and fetches the matching issues. Results are displayed as cards, with a Load More option for the next page.

Search results are cached in LocalStorage for 10 minutes. The cache keeps up to 15 entries and removes older entries when the limit is exceeded. Each API request asks for 10 issues per page. GitHub's search API limits accessible results to 1,000 per search.

The tracker uses a separate LocalStorage entry for saved issues. When an issue is added, edited, updated, or deleted, the stored data and displayed cards are updated.

## Handling requests and data

A few things in the implementation are worth mentioning:

- Search requests check the response status and display useful messages for API errors, including rate limits.
- Older search requests are prevented from replacing the results of a newer search.
- Duplicate issues are checked before saving.
- Only the issue information needed by the app is kept in the search cache, rather than storing the entire API response.
- URLs entered manually are checked before being displayed as links.

## Built with

- HTML
- CSS
- Vanilla JavaScript
- GitHub REST API
- Browser LocalStorage

No frontend framework or package installation is needed.

## Run locally

Clone the repository:

```bash
git clone https://github.com/rana-0227/dev-radar.git
```

Open the project folder:

```bash
cd dev-radar
```

Open `index.html` in your browser. You can also use VS Code with Live Server while developing.

## Current limitations

- Saved issues are stored in the current browser only. They are not synced between devices.
- There is no account system or backend.
- GitHub API rate limits apply to searches.
- Cached search results may be up to 10 minutes old.

## Repository

[github.com/rana-0227/dev-radar](https://github.com/rana-0227/dev-radar)