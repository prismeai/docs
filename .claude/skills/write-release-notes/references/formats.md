# Release notes formats

The examples come from v27.10.0 and v27.11.0. Copy the structure, not the content.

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

<Update label="v27.11.0" description="Releasing version v27.11.0">

<Warning>
**Actions required before upgrading** if you self-host, use custom roles or organization API keys that create agents or knowledge bases, or install apps that use `assumeRole`. Five other changes only break specific setups, and four change a behaviour with nothing to do.

[See who is impacted in v27.11.0 →](/get-started/breaking-changes#v27-11-0)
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

<Update label="v27.10.0" description="Releasing version v27.10.0">
...
```

The `<Warning>` does not list the changes: in one or two sentences, it names who must act and counts the other changes, then links to the release's Breaking Changes section, which says who is impacted by each one. Mintlify builds the anchor from the label: `v27.10.0` becomes `#v27-10-0`. A release without actions or breaking changes has no `<Warning>`.

## `get-started/breaking-changes.mdx`

The examples come from v27.11.0. The page has no summary table: each release is one `<Update>` section, placed above the previous release's.

### The four tiers

Sort every action and breaking change of the release by what it asks of the reader. Show a tier only when the release has something in it, in this order:

| Tier | Callout | Goes there when |
|---|---|---|
| **Actions required · Self-hosted platforms only** | `icon="server" color="#E57373"` | Only a self-hosted operator can do it: Helm upgrade, values, env vars, API gateway configuration, migration scripts run on the platform. On Prisme.ai SaaS, Prisme.ai does it. |
| **Actions required · All platforms, SaaS and self-hosted** | `icon="globe" color="#E57373"` | A customer must act on SaaS too, or something stops working: roles, permissions, API keys, grants, workspace settings. |
| **Breaking changes** | `icon="triangle-exclamation" color="#C9963F"` | It breaks only a specific setup or usage, and that setup can be named in the Impacted if line. |
| **Behaviour changes** | `icon="circle-info" color="#A3AAB8"` | Something behaves differently, but nothing to do in most cases. |

When a change hesitates between two tiers, choose and tell the operator which calls you made. A change in the "All platforms" tier can still end with a self-hosted-only step.

Each tier opens with its fixed sentence, copied exactly:

```mdx
<Callout icon="server" color="#E57373">
**Actions required** · <span className="tier-scope">Self-hosted platforms only</span> — before upgrading. On Prisme.ai SaaS, they are done for you.

<AccordionGroup>
...
</AccordionGroup>
</Callout>

<Callout icon="globe" color="#E57373">
**Actions required** · <span className="tier-scope">All platforms, SaaS and self-hosted</span> — something stops working until you act.

<Callout icon="triangle-exclamation" color="#C9963F">
**Breaking changes** — each one breaks only the setup named under its title. If it's yours, open it to see what to do.

<Callout icon="circle-info" color="#A3AAB8">
**Behaviour changes** — nothing to do in most cases.
```

### One accordion per change

```mdx
<Update label="v27.11.0" description="Actions and breaking changes">

<Callout icon="server" color="#E57373">
**Actions required** · <span className="tier-scope">Self-hosted platforms only</span> — before upgrading. On Prisme.ai SaaS, they are done for you.

<AccordionGroup>
<Accordion title="Workspace assets need new API gateway routes" description={<span className="impact-line">Impacted if: you <span className="impact-kw">self-host</span> with Helm <span className="impact-kw">prismeai-core older than 1.15.0</span>, or your <span className="impact-kw">own API gateway configuration</span></span>}>
**What changes:** workspace assets need the `assets` endpoint and the `assetUploads` pipeline of the API gateway. Without them, anonymous visitors get a `401` on public assets and publishing a large site times out.

**What to do:** upgrade Helm `prismeai-core` `1.15.1`. If you maintain your own API gateway configuration, add the `assets` endpoint and the `assetUploads` pipeline instead. See [Configuration → Serving workspace assets](/self-hosting/kubernetes/configuration#serving-workspace-assets).
</Accordion>
</AccordionGroup>
</Callout>

</Update>
```

- **Title:** the change as a short statement, sentence case, no final period. Titles must be unique across the whole page: Mintlify derives an anchor from each one.
- **Impacted if** (`description`): the setup that is affected, in reader terms, so readers open only the changes that concern them. Wrap the two or three deciding words in `<span className="impact-kw">`. The value must be a single `<span className="impact-line">`: a fragment `<>…</>` renders a blank page.
- **What changes:** what behaves differently and what the reader sees when it breaks (error, status, missing data).
- **What to do:** the action, as one sentence or a numbered list ordered as the upgrade runs, then a `See [...](...)` link. In the Behaviour tier, write "nothing to do" when that is true, or say what to check.
- Put options and flags in backticks, also inside the Impacted if line: a bare `--flag` renders as an em dash.
- Helm: the chart and its version, in the Impacted if line and the What to do (`prismeai-core older than 1.15.0`, upgrade `prismeai-core` `1.15.1`).

The tiers, the Impacted if line and the keywords are styled in `custom.css` (`.tier-scope`, `.impact-line`, `.impact-kw`, and the accordion-in-callout rules). Do not restyle them per release.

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
| `<Warning>` + "See who is impacted →" | `**Breaking changes & actions required:** ... (URL)` followed by one line per action and breaking change of the release: its title, then who is impacted |
