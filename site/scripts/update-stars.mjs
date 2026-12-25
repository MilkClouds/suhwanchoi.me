import { readFile, writeFile } from 'node:fs/promises';

const page = new URL('../../_site/index.html', import.meta.url);
let html = await readFile(page, 'utf8');

async function github(path) {
  const response = await fetch('https://api.github.com/' + path, {
    headers: process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {},
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

function stars({ stargazers_count: count }) {
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid star count');
  return count;
}

async function owaOrgStars() {
  let total = 0;
  for (let page = 1; ; page++) {
    const repos = await github('orgs/open-world-agents/repos?type=public&per_page=100&page=' + page);
    if (page === 1 && !repos.length) throw new Error('Missing OWA repositories');
    for (const repo of repos) {
      if (!repo.fork && repo.full_name.toLowerCase() !== 'worv-ai/d2e') total += stars(repo);
    }
    if (repos.length < 100) return total;
  }
}

async function owaStars() {
  const [org, d2e] = await Promise.all([owaOrgStars(), github('repos/worv-ai/D2E')]);
  return org + stars(d2e);
}

const links = /<a class="stars" href="https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/stargazers">[\d,]+|data-stars="owa"[^>]*>[\d,]+\+?/g;
const updates = await Promise.all(Array.from(html.matchAll(links), async ([link, repo]) => {
  try {
    const count = repo ? stars(await github('repos/' + repo)) : await owaStars();
    const label = !repo && count >= 100
      ? (Math.floor(count / 100) * 100).toLocaleString('en-US') + '+'
      : count.toLocaleString('en-US');
    console.log(repo ?? 'OWA + D2E', count);
    return link.replace(/[\d,]+\+?$/, label);
  } catch (error) {
    console.warn(repo ?? 'OWA + D2E', error.message, 'Keeping the checked-in count.');
    return link;
  }
}));
let index = 0;
html = html.replace(links, () => updates[index++]);
await writeFile(page, html);
