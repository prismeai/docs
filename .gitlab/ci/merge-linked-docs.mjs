#!/usr/bin/env node
/**
 * Merge into dev the docs merge requests whose code merge requests are all merged.
 *
 * A docs MR names its code MRs on a "Code:" line of its description, with full
 * references or URLs (a bare !123 would point at this project):
 *
 *   Code: gogowego-devsecops/dev/apps!123, https://gitlab.com/prisme.ai/prisme.ai/-/merge_requests/456
 *
 * For each open, linked docs MR targeting dev:
 *   - a code MR still open: wait for the next run;
 *   - every code MR merged: merge the docs MR;
 *   - otherwise (code MR closed or unreadable, docs MR draft, in conflict…):
 *     leave a note on the docs MR, once per commit, and leave it open.
 *
 * Environment:
 *   DOCS_MERGE_TOKEN  token (scope api) of a Maintainer of this project, since dev
 *                     is protected, who can also read the code projects
 *   DRY_RUN           "1": report what would happen, change nothing
 */

// Hard-coded rather than read from CI_* variables: a pipeline variable must not
// be able to send the token elsewhere.
const API = 'https://gitlab.com/api/v4';
const DOCS = 'prisme.ai/docs';
const TARGET = 'dev';
const MARKER = 'merge-linked-docs';

const token = process.env.DOCS_MERGE_TOKEN;
const dryRun = process.env.DRY_RUN === '1';

const enc = encodeURIComponent;

async function call(path, method = 'GET', body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'PRIVATE-TOKEN': token, ...(body && { 'Content-Type': 'application/json' }) },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) {
    const error = new Error(`${method} ${path} -> HTTP ${res.status}: ${text}`);
    error.status = res.status;
    throw error;
  }
  return { data: text ? JSON.parse(text) : null, next: res.headers.get('x-next-page') };
}

async function all(path) {
  const items = [];
  for (let page = '1'; page; ) {
    const sep = path.includes('?') ? '&' : '?';
    const { data, next } = await call(`${path}${sep}per_page=100&page=${page}`);
    items.push(...data);
    page = next;
  }
  return items;
}

/** Code MRs named on the "Code:" lines of a description, as [project path, iid]. */
export function codeRefs(description = '') {
  const refs = new Map();
  for (const line of description.split('\n')) {
    const match = line.match(/^[\s>*_-]*code(?:\s*MRs?)?[*_\s]*:(.*)$/i);
    if (!match) continue;
    const text = match[1];
    for (const [, path, iid] of text.matchAll(/https:\/\/gitlab\.com\/([\w.-]+(?:\/[\w.-]+)+?)\/-\/merge_requests\/(\d+)/g)) {
      refs.set(`${path}!${iid}`, [path, iid]);
    }
    for (const [, path, iid] of text.matchAll(/(?<![\w./-])([\w.-]+(?:\/[\w.-]+)+)!(\d+)/g)) {
      refs.set(`${path}!${iid}`, [path, iid]);
    }
  }
  return [...refs.values()];
}

/** Leaves a note on the docs MR, unless the same note was already left for this commit. */
async function noteOnce(mr, kind, text) {
  const marker = `<!-- ${MARKER}:${kind}:${mr.sha} -->`;
  const notes = await all(`/projects/${enc(DOCS)}/merge_requests/${mr.iid}/notes?sort=desc`);
  if (notes.some((note) => note.body.includes(marker))) return;
  if (dryRun) return;
  await call(`/projects/${enc(DOCS)}/merge_requests/${mr.iid}/notes`, 'POST', { body: `${text}\n\n${marker}` });
}

export async function handle(mr, refs) {
  const code = [];
  for (const [path, iid] of refs) {
    const ref = `${path}!${iid}`;
    try {
      const { data } = await call(`/projects/${enc(path)}/merge_requests/${iid}`);
      code.push({ ref, state: data.state });
    } catch (error) {
      if (error.status !== 404 && error.status !== 403) throw error;
      code.push({ ref, state: 'unreadable' });
    }
  }

  const waiting = code.filter((c) => c.state === 'opened' || c.state === 'locked');
  if (waiting.length) return `waiting for ${waiting.map((c) => c.ref).join(', ')}`;

  const unreadable = code.filter((c) => c.state === 'unreadable');
  if (unreadable.length) {
    await noteOnce(mr, 'unreadable', `The merge job cannot read ${unreadable.map((c) => c.ref).join(', ')}: check the \`Code:\` line, or give the job's account access to that project.`);
    return `unreadable ${unreadable.map((c) => c.ref).join(', ')}`;
  }

  const closed = code.filter((c) => c.state === 'closed');
  if (closed.length) {
    await noteOnce(mr, 'closed', `${closed.map((c) => c.ref).join(', ')} was closed without being merged, so this docs MR stays open. Update the \`Code:\` line, or close this MR.`);
    return `code closed: ${closed.map((c) => c.ref).join(', ')}`;
  }

  // Every code MR is merged.
  if (mr.draft) {
    await noteOnce(mr, 'draft', 'The code is merged, but this docs MR is still a draft, so it was not merged. Mark it as ready: the next run merges it.');
    return 'code merged, docs MR is a draft';
  }

  const { data: fresh } = await call(`/projects/${enc(DOCS)}/merge_requests/${mr.iid}?with_merge_status_recheck=true`);
  const status = fresh.detailed_merge_status;
  if (status === 'checking' || status === 'unchecked' || status === 'preparing') return `merge status "${status}", next run`;
  if (status === 'need_rebase') {
    if (!dryRun) await call(`/projects/${enc(DOCS)}/merge_requests/${mr.iid}/rebase`, 'PUT');
    return 'rebased, merged on the next run';
  }
  if (status !== 'mergeable') {
    await noteOnce(mr, `status-${status}`, `The code is merged, but this docs MR cannot be merged automatically (merge status \`${status}\`). Fix it, the next run merges it.`);
    return `not mergeable: ${status}`;
  }

  if (dryRun) return 'would merge';
  try {
    await call(`/projects/${enc(DOCS)}/merge_requests/${mr.iid}/merge`, 'PUT', { sha: fresh.sha });
  } catch (error) {
    // 405/406/409/422: GitLab refused this merge; anything else is unexpected.
    if (![405, 406, 409, 422].includes(error.status)) throw error;
    await noteOnce(mr, 'merge-refused', `The code is merged, but GitLab refused to merge this docs MR:\n\n\`\`\`\n${error.message}\n\`\`\``);
    return `merge refused (HTTP ${error.status})`;
  }
  await call(`/projects/${enc(DOCS)}/merge_requests/${mr.iid}/notes`, 'POST', {
    body: `Merged into \`${TARGET}\` by the merge job: ${code.map((c) => c.ref).join(', ')} merged.`,
  });
  return 'merged';
}

async function main() {
  if (!token) {
    console.error('DOCS_MERGE_TOKEN must be set (Settings > CI/CD > Variables).');
    process.exit(2);
  }
  if (dryRun) console.log('Dry run: nothing is merged, rebased or commented.');
  const mrs = await all(`/projects/${enc(DOCS)}/merge_requests?state=opened&target_branch=${TARGET}`);
  let failed = false;
  let unlinked = 0;
  for (const mr of mrs) {
    const refs = codeRefs(mr.description ?? '');
    if (!refs.length) {
      unlinked++;
      continue;
    }
    try {
      console.log(`!${mr.iid} ${mr.title}\n  -> ${await handle(mr, refs)}`);
    } catch (error) {
      failed = true;
      console.error(`!${mr.iid} ${mr.title}\n  -> error: ${error.message}`);
    }
  }
  console.log(`${mrs.length} open MR(s) to ${TARGET}, ${unlinked} without a "Code:" line.`);
  process.exit(failed ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
