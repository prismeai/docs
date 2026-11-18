# Release notes formats

The examples come from v27.10.0. Copy the structure, not the content.

## Entry style

- One line per user-visible change: `- **<Product>:** <what the user can now do, or what changed for them>.`
- Use product names as the docs use them: `Chat`, `Agent Creator`, `Agent Factory`, `AI Governance`, `LLM Gateway`, `Knowledges`, `Builder`, `Runtime`, `Automations`, `Custom Code`, `Events`, `Platform`, `API Gateway`, `Embed`, `Secure Chat`, the connector name (`Microsoft Teams`, `Google Workspaces`), or `App+MCP connectors` for all of them. Service names (`prismeai-crawler`, `prismeai-functions`) are for self-hosting changes.
- Bugfixes describe the behaviour that works again, not the bug: "Drive files over 1.45 MB are indexed in knowledge bases again".
- Put the configuration in backticks at the end of the sentence: "(`EVENTS_STORAGE_WRITE_MODE`)".
- Security: `- **<Product>:** Security improvements`, one line per product, in **Improvements**.
- Order the sections as **Features**, **Improvements**, **Bugfixes**. Group a section's entries by product, roughly from the end-user surfaces to the infra.
- Every Helm release is listed at the end of **Improvements**, as in every previous release, with its chart name and version: one bold parent bullet per chart, then one sub-bullet per version, newest first. An action or breaking change about Helm always names the chart and the version too: Helm `prismeai-apps` `0.9.1`.

```
- **Helm chart prismeai-core:**
  - `1.13.0`: Generates the api-gateway `PLATFORM_SERVICE_ACCOUNTS` from `global.platformServiceAccount`, so that ...
- **Helm chart prismeai-apps:**
  - `0.9.1`: Runs the Python functions in a `python` container separate from the `node` one; ...
```

## `get-started/whats-new.mdx`

Relative links, as `See [Title](/path#anchor).` at the end of the entry. Every entry ends with a period. A parent bullet with sub-bullets ends with `:` and has no period.

```mdx
## Latest Release

<Update label="v27.10.0" description="Releasing version v27.10.0">

<Warning>
**This version contains breaking changes — check them before upgrading.**

- Self-hosted: Node and Python functions run in two containers (`prismeai-apps` `0.9.1`): move the functions `resources` to `node.resources` and `python.resources`, ... See [Kubernetes resources → Functions sizing](/self-hosting/kubernetes/resources#functions-sizing).
- The crawler webhook only accepts the crawler's platform identity: upgrade the API gateway and Helm `prismeai-core` `1.13.0` together.

[See the v27.10.0 breaking changes and actions →](/get-started/breaking-changes#v27-10-0)
</Warning>

**Features:**
- **Agent Creator:** A Web Reader capability lets agents read the content of a web page from its URL. ... See [Web Reader](/products/agent-factory/web-reader).

**Improvements:**
- **API Gateway:** Security improvements.
- **Helm chart prismeai-apps:**
  - `0.9.1`: ... See [Kubernetes resources → Functions sizing](/self-hosting/kubernetes/resources#functions-sizing).

**Bugfixes:**
- **Builder:** Redeploying an app from a script no longer turns it from public back to sign-in required.

</Update>

## Previous Releases

<Update label="v27.9.1" description="Releasing version v27.9.1">
...
```

Mintlify builds the anchor from the label: `v27.10.0` becomes `#v27-10-0`. A release without breaking changes has no `<Warning>`.

## `get-started/breaking-changes.mdx`

1. **Table row**, newest first, under the existing header. Use short phrases separated by `;`, and name the charts with their versions.

```
| [v27.10.0](#v27-10-0) | **Actions:** Upgrade Helm `prismeai-apps` `0.9.1` and `prismeai-core` `1.13.0`; Move the `prismeai-functions` `resources` to ...; Set `allow_internal_url_targets` for MCP servers on a private network<br />**Breaking:** Node and Python functions run in two containers; The capabilities catalog refuses private MCP addresses; ... |
```

2. **Section**, placed above the previous release's.

```mdx
<Update label="v27.10.0" description="Actions and breaking changes">

<Note>
**Actions to take**

1. **Size the two functions containers.** Helm `prismeai-apps` `0.9.1` runs the functions in two containers. In the `prismeai-functions` values, ... **While your values still set `resources`, the chart fails to render** ... See [...](...).
2. **Self-hosted: upgrade the API gateway and Helm `prismeai-core` `1.13.0` together.** ...
</Note>

**Breaking changes**

- **Node and Python functions run in two containers.** From Helm `prismeai-apps` `0.9.1`, ...
- **Only platform administrators can register a workspace** or rename a registered one. Workspaces already registered stay registered.

</Update>
```

- **Actions** are numbered, imperative and ordered as the upgrade runs. Prefix self-hosted-only actions with `Self-hosted:`.
- **Breaking changes** start with a bold statement of the change, then say what it breaks and why.

## Plain-text changelog `CHANGELOG-vX.Y.Z.md`

The content is the same as What's New. The changes:
- the header and the breaking-changes line, shown below;
- plain absolute URLs in parentheses at the end of the line;
- **no trailing period**;
- no `<Warning>` and no MDX.

```
# v27.10.0

**Breaking changes & actions required:** this version contains breaking changes, check them before upgrading (https://docs.prisme.ai/get-started/breaking-changes#v27-10-0)
- Self-hosted: Node and Python functions run in two containers (`prismeai-apps` `0.9.1`): move ... (https://docs.prisme.ai/self-hosting/kubernetes/resources#functions-sizing)
- The crawler webhook only accepts the crawler's platform identity: upgrade the API gateway and Helm `prismeai-core` `1.13.0` together

**Features:**
- **Agent Creator:** A Web Reader capability lets agents read the content of a web page from its URL. ... (https://docs.prisme.ai/products/agent-factory/web-reader)

**Improvements:**
- **API Gateway:** Security improvements
- **Helm chart prismeai-apps:**
  - `0.9.1`: ... (https://docs.prisme.ai/self-hosting/kubernetes/resources#functions-sizing)

**Bugfixes:**
- **Builder:** Redeploying an app from a script no longer turns it from public back to sign-in required
```

## Converting between the two

| What's New | Plain text |
|---|---|
| `... does X. See [Title](/a/b#c).` | `... does X (https://docs.prisme.ai/a/b#c)` |
| `... does X.` | `... does X` |
| `<Warning>` list + "See the breaking changes →" | `**Breaking changes & actions required:** ... (URL)` followed by the list |
