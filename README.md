# Ghrel

Explore download counts for the releases of a public GitHub repository. Enter an
owner and select a repository to see a line chart and a breakdown of downloads
per file, for up to the first 100 releases returned by GitHub, alongside the
repository's GitHub star count.

## Development

Requires Node.js 24 and npm.

```bash
npm ci
npm start
```

Open `http://localhost:4200/`. Run tests with `npm test -- --watch=false` and
build with `npm run build`.

The app uses the GitHub REST API without authentication. Only public data is
available, and GitHub's unauthenticated API rate limits apply. Owners with
many repositories require multiple API requests.

## GitHub Pages

In the repository settings, set **Pages → Build and deployment → Source** to
**GitHub Actions**. Push a tag in the exact format `vX.Y.Z` (for example,
`v1.0.0`) to trigger the deployment workflow. The workflow sets the base path
for project sites automatically and uses `/` for `*.github.io` repositories.
Routes use URL fragments, so direct links and refreshes work on GitHub Pages.
