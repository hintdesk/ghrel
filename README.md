# GHREL

GHREL shows release asset download counts for public GitHub repositories.

**Homepage:** [https://hintdesk.github.io/ghrel/](https://hintdesk.github.io/ghrel/)

Enter a GitHub username or organization and choose a repository from the
suggestions. The dashboard shows:

- The repository's GitHub star count.
- A line chart of downloads per release.
- A breakdown of downloads for each release asset and a total per release.
- The combined download count for the displayed releases.

The chart, table, and combined total cover up to the first 100 releases returned
by GitHub, not necessarily every release in the repository.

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

