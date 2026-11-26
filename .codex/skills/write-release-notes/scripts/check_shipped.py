#!/usr/bin/env python3
"""Tell, for docs merge requests, whether the code they document shipped in a release.

Reads each docs MR description, finds the code merge requests it cites
(`group/project!N` or `.../-/merge_requests/N`), and checks whether their merge
commit is contained in the release tag of their repository.

Usage:
  GITLAB_TOKEN=... check_shipped.py v27.10.0 56 46 79
  GITLAB_TOKEN=... check_shipped.py v27.10.0 --merged-since 2026-11-09T16:30:00Z
  GITLAB_TOKEN=... check_shipped.py v27.10.0 --opened

Short project names (`prismeai-workspaces!502`, `prisme.ai!1366`) are resolved
with --journal (the release tool's journal-X.Y.Z.jsonl, whose `tag` events name
every tagged repository) or with the built-in defaults below.
"""
import argparse
import json
import os
import re
import sys
import urllib.parse
import urllib.request

DOCS_PROJECT = "88542754"  # prisme.ai/docs
DEFAULT_REPOS = [
    "prisme.ai/prisme.ai",
    "gogowego-devsecops/dev/prismeai-workspaces",
    "gogowego-devsecops/dev/apps",
    "gogowego-devsecops/dev/prisme.ai-crawler",
    "gogowego-devsecops/dev/prisme.ai-searchengine",
]
REF = re.compile(r"([\w.-]+(?:/[\w.-]+)*)(?:!|/-/merge_requests/)(\d+)")


def get(path):
    req = urllib.request.Request(
        "https://gitlab.com/api/v4/" + path,
        headers={"PRIVATE-TOKEN": os.environ["GITLAB_TOKEN"]},
    )
    try:
        return json.load(urllib.request.urlopen(req))
    except Exception as e:  # report and go on: one bad reference must not stop the run
        return {"error": str(e)}


def repos_from_journal(path):
    repos = []
    for line in open(path):
        event = json.loads(line)
        if event.get("event") == "tag":
            repos.append(event["target"])
    return repos


def resolve(name, repos):
    for repo in repos:
        if repo == name or repo.endswith("/" + name):
            return repo
    base = name.split("/")[-1]
    for repo in repos:
        if repo.split("/")[-1] == base:
            return repo
    return name if "/" in name else None


def docs_mrs(args):
    if args.iids:
        return [get(f"projects/{DOCS_PROJECT}/merge_requests/{i}") for i in args.iids]
    if args.opened:
        return get(f"projects/{DOCS_PROJECT}/merge_requests?state=opened&per_page=100")
    mrs = get(
        f"projects/{DOCS_PROJECT}/merge_requests?state=merged&target_branch=dev"
        f"&updated_after={args.merged_since}&per_page=100"
    )
    return [m for m in mrs if m.get("merged_at", "") >= args.merged_since]


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("tag", help="release tag, e.g. v27.10.0")
    parser.add_argument("iids", nargs="*", type=int, help="docs MR iids")
    parser.add_argument("--merged-since", help="every docs MR merged into dev after this ISO date")
    parser.add_argument("--opened", action="store_true", help="every open docs MR")
    parser.add_argument("--journal", help="journal-X.Y.Z.jsonl of the release tool")
    args = parser.parse_args()
    if not (args.iids or args.merged_since or args.opened):
        parser.error("give docs MR iids, --merged-since or --opened")
    repos = repos_from_journal(args.journal) if args.journal else DEFAULT_REPOS

    for mr in sorted(docs_mrs(args), key=lambda m: m.get("iid", 0)):
        if "error" in mr:
            print(mr["error"])
            continue
        verdicts = []
        for name, number in sorted(set(REF.findall(mr.get("description") or ""))):
            if name in ("docs", "prisme.ai/docs") or name.endswith("/docs"):
                continue
            project = resolve(name, repos)
            if not project:
                verdicts.append(f"{name}!{number}: unknown project")
                continue
            q = urllib.parse.quote(project, safe="")
            code = get(f"projects/{q}/merge_requests/{number}")
            state = code.get("state", "?")
            if state != "merged":
                verdicts.append(f"{project.split('/')[-1]}!{number}: {state} -> NOT SHIPPED")
                continue
            sha = code.get("merge_commit_sha") or code.get("squash_commit_sha") or code.get("sha")
            tags = get(f"projects/{q}/repository/commits/{sha}/refs?type=tag")
            names = [t["name"] for t in tags] if isinstance(tags, list) else []
            shipped = args.tag in names
            verdicts.append(
                f"{project.split('/')[-1]}!{number}: merged {code['merged_at'][:10]}"
                f" -> {'in ' + args.tag if shipped else 'NOT in ' + args.tag}"
            )
        flag = "draft " if mr.get("draft") else ""
        print(f"!{mr['iid']} [{flag}{mr.get('state')}] {mr.get('title', '')[:80]}")
        print("    " + ("; ".join(verdicts) if verdicts else "no code MR cited: decide by reading it"))


if __name__ == "__main__":
    sys.exit(main())
