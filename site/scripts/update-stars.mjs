import { readFile, writeFile } from 'node:fs/promises';

const page = new URL('../../_site/index.html', import.meta.url);
let html = await readFile(page, 'utf8');
const stars = /<a class="stars" href="https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/stargazers">[\d,]+/g;
for (const [link, repo] of html.matchAll(stars)) {
  try {
    const response = await fetch('https://api.github.com/repos/' + repo, {
      headers: process.env.GH_TOKEN ? { Authorization: 'Bearer ' + process.env.GH_TOKEN } : {},
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const { stargazers_count: count } = await response.json();
    if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid star count');
    html = html.replace(link, link.replace(/[\d,]+$/, count.toLocaleString('en-US')));
    console.log(repo, count);
  } catch (error) {
    console.warn(repo, error.message, 'Keeping the checked-in count.');
  }
}
await writeFile(page, html);
