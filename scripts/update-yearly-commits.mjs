import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { renderTerminalCard } from './terminal-card.mjs';

const login = process.env.GITHUB_LOGIN || 'Subham-KRLX';
const token = process.env.GH_TOKEN;
if (!token) {
  throw new Error('GH_TOKEN is required');
}

const now = new Date();
const year = now.getUTCFullYear();

const userResponse = await fetch(`https://api.github.com/users/${login}`, {
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'User-Agent': `${login}-profile-readme`
  }
});
const userPayload = await userResponse.json();
if (!userResponse.ok) {
  throw new Error(`GitHub user request failed: ${JSON.stringify(userPayload)}`);
}

const startYear = new Date(userPayload.created_at).getUTCFullYear();
const yearFields = [];
for (let candidate = startYear; candidate <= year; candidate += 1) {
  const from = `${candidate}-01-01T00:00:00Z`;
  const to = candidate === year ? now.toISOString() : `${candidate}-12-31T23:59:59Z`;
  yearFields.push(`
    y${candidate}: contributionsCollection(from: "${from}", to: "${to}") {
      totalCommitContributions
    }
  `);
}

const response = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': `${login}-profile-readme`
  },
  body: JSON.stringify({
    query: `
      query($login: String!) {
        user(login: $login) {
          ${yearFields.join('\n')}
        }
      }
    `,
    variables: { login }
  })
});

const payload = await response.json();
if (!response.ok || payload.errors) {
  throw new Error(`GitHub API request failed: ${JSON.stringify(payload.errors || payload)}`);
}

const commitsByYear = payload.data.user;
const currentYearCommits = commitsByYear[`y${year}`].totalCommitContributions;
const allTimeCommits = Object.values(commitsByYear).reduce(
  (total, period) => total + period.totalCommitContributions,
  0
);

// Pull requests in public repositories, counted by the search API.
async function countPullRequests(filter) {
  const query = encodeURIComponent(`author:${login} is:public type:pr ${filter}`.trim());
  const searchResponse = await fetch(`https://api.github.com/search/issues?q=${query}&per_page=1`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': `${login}-profile-readme`
    }
  });
  const searchPayload = await searchResponse.json();
  if (!searchResponse.ok) {
    throw new Error(`GitHub search failed for "${filter}": ${JSON.stringify(searchPayload)}`);
  }
  return searchPayload.total_count;
}

const pullRequests = await countPullRequests('');
const mergedPullRequests = await countPullRequests('is:merged');

// Issues in public repositories, counted the same way.
async function countIssues(filter) {
  const query = encodeURIComponent(`author:${login} is:public type:issue ${filter}`.trim());
  const searchResponse = await fetch(`https://api.github.com/search/issues?q=${query}&per_page=1`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': `${login}-profile-readme`
    }
  });
  const searchPayload = await searchResponse.json();
  if (!searchResponse.ok) {
    throw new Error(`GitHub search failed for issues "${filter}": ${JSON.stringify(searchPayload)}`);
  }
  return searchPayload.total_count;
}

const issues = await countIssues('');
const closedIssues = await countIssues('is:closed');

const blocks = {
  'yearly-commits': [
    `    <img src="https://img.shields.io/badge/${year}_Public_Commits-${currentYearCommits}-F6C85F?style=for-the-badge&logo=git&logoColor=black" alt="${currentYearCommits} public commit contributions in ${year}"/>`,
    `    <img src="https://img.shields.io/badge/All_Time_Public_Commits-${allTimeCommits}-FF6B6B?style=for-the-badge&logo=github&logoColor=white" alt="${allTimeCommits} all-time public commit contributions"/>`
  ],
  'pull-requests': [
    `    <img src="https://img.shields.io/badge/Public_PRs-${pullRequests}-00D1FF?style=for-the-badge&logo=github&logoColor=white" alt="${pullRequests} public pull requests"/>`,
    `    <img src="https://img.shields.io/badge/Merged_PRs-${mergedPullRequests}-79FF71?style=for-the-badge&logo=git&logoColor=black" alt="${mergedPullRequests} merged pull requests"/>`
  ]
};

const readmePath = new URL('../README.md', import.meta.url);
let readme = await readFile(readmePath, 'utf8');
for (const [name, lines] of Object.entries(blocks)) {
  const markerPattern = new RegExp(`( *)<!-- ${name}:start -->[\\s\\S]*?<!-- ${name}:end -->`);
  const match = readme.match(markerPattern);
  if (!match) {
    throw new Error(`${name} markers were not found in README.md`);
  }
  const indent = match[1];
  const block = [`${indent}<!-- ${name}:start -->`, ...lines, `${indent}<!-- ${name}:end -->`].join('\n');
  readme = readme.replace(markerPattern, () => block);
}
await writeFile(readmePath, readme);

const assets = new URL('../assets/', import.meta.url);
await mkdir(assets, { recursive: true });

// Language mix across public repositories you own, by code size.
const languageResponse = await fetch('https://api.github.com/graphql', {
  method: 'POST',
  headers: {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
    'User-Agent': `${login}-profile-readme`
  },
  body: JSON.stringify({
    query: `
      query($login: String!) {
        user(login: $login) {
          repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
            nodes {
              languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
                edges { size node { name color } }
              }
            }
          }
        }
      }
    `,
    variables: { login }
  })
});
const languagePayload = await languageResponse.json();
if (!languageResponse.ok || languagePayload.errors) {
  throw new Error(`GitHub language request failed: ${JSON.stringify(languagePayload.errors || languagePayload)}`);
}
const languageSizes = new Map();
for (const repository of languagePayload.data.user.repositories.nodes) {
  for (const { size, node } of repository.languages.edges) {
    const current = languageSizes.get(node.name) || { size: 0, color: node.color || '#8B949E' };
    current.size += size;
    languageSizes.set(node.name, current);
  }
}
const totalLanguageSize = [...languageSizes.values()].reduce((total, language) => total + language.size, 0);
const languages = [...languageSizes.entries()]
  .sort((a, b) => b[1].size - a[1].size)
  .slice(0, 4)
  .map(([name, language]) => ({ name, color: language.color, percent: (100 * language.size) / totalLanguageSize }));

const card = renderTerminalCard({
  year,
  sinceYear: startYear,
  repositories: userPayload.public_repos,
  languages,
  yearCommits: currentYearCommits,
  allTimeCommits,
  pullRequests,
  mergedPullRequests,
  issues,
  closedIssues
});
await writeFile(new URL('terminal.svg', assets), card);

// The public trophy services come and go, so keep a copy in the repository.
// If every service fails, the last saved copy stays in place.
const trophyHosts = ['github-profile-trophy-five.vercel.app', 'github-trophy.vercel.app', 'github-trophies.vercel.app'];
let trophiesSaved = false;
for (const host of trophyHosts) {
  try {
    const trophyResponse = await fetch(`https://${host}/?username=${login}&theme=radical&no-frame=true&margin-w=20&row=1&column=4`, {
      signal: AbortSignal.timeout(30000)
    });
    const trophies = await trophyResponse.text();
    if (trophyResponse.ok && trophies.trimStart().startsWith('<svg') && trophies.includes('Commits')) {
      await writeFile(new URL('trophies.svg', assets), trophies);
      trophiesSaved = true;
      console.log(`Saved trophies from ${host}`);
      break;
    }
    console.warn(`Trophies from ${host} looked wrong (status ${trophyResponse.status})`);
  } catch (error) {
    console.warn(`Trophies from ${host} failed: ${error.message}`);
  }
}
if (!trophiesSaved) {
  console.warn('Every trophy service failed, keeping the saved trophies');
}

console.log(`Updated ${year} commits to ${currentYearCommits}, all-time commits to ${allTimeCommits}, PRs to ${pullRequests} (${mergedPullRequests} merged)`);
