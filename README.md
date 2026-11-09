# Prisme.ai documentation

*Works best with node 22*

### Development

Install the [Mintlify CLI](https://www.npmjs.com/package/mintlify) to preview the documentation changes locally. To install, use the following command

```
npm i -g mintlify
```

Run the following command at the root of your documentation (where docs.json is)

```
mintlify dev
```

### Syncing the API reference spec

The OpenAPI spec at `api-reference/swagger.yml` is a copy of the [upstream spec](https://gitlab.com/prisme.ai/prisme.ai/-/blob/main/specifications/swagger.yml), normalized for Mintlify (summaries, tag descriptions, deduplicated operation IDs, …). When you drop in a fresh upstream copy, a pre-commit hook auto-applies the transformations.

`npm install` is the only setup step; it configures the git hook (via the `prepare` script) and installs the `yaml` parser used by the transform. To run the transform manually at any time:

```
npm run swagger:transform
```

### Publishing Changes

Mintlify deploys `main` to https://docs.prisme.ai on every push that changes files (a push with an empty commit deploys nothing). It builds from the GitLab copy of this repository ([prisme.ai/docs](https://gitlab.com/prisme.ai/docs)), connected in the Mintlify dashboard (**Git Settings**), and is notified by its webhook (GitLab **Settings > Webhooks**, `leaves.mintlify.com`, push events). The Mintlify GitHub App is suspended.

### Checking the docs

The GitLab copy of this repository ([prisme.ai/docs](https://gitlab.com/prisme.ai/docs)) runs `.gitlab-ci.yml`:

- **`validate`** and **`broken-links`** run `mint validate` and `mint broken-links` on every merge request and on `main`. They do not block yet, because `main` still has errors; make them blocking (`allow_failure: false`) once `main` passes.
- **`pages`** runs on every push to `dev`. It exports the docs as a static site (`mint export`) and publishes it on this project's GitLab Pages site, https://docs-0c2bd9.gitlab.io, visible to project members only, as the `integration` environment. The export takes about four minutes.
- Mintlify deploys `main` to https://docs.prisme.ai itself, through its GitLab webhook.

The project's GitLab plan has a single Pages site and no parallel deployments, so merge requests have no GitLab Pages preview.

To turn on deployment from GitLab:

1. In the Mintlify dashboard, **Git Settings**: connect GitLab with the project ID and a project access token (role Maintainer, scopes `api` and `read_api`), branch `main`.
2. In GitLab, **Settings > Webhooks**: add `https://leaves.mintlify.com/gitlab-webhook` with the dashboard's webhook token as **Secret token**, and tick **Push events** (deploys `main`) and **Merge request events** (Mintlify previews).
3. Uninstall the Mintlify GitHub App from the GitHub repository.

#### Troubleshooting

- Mintlify dev isn't running - Run `mintlify install` it'll re-install dependencies.
- Page loads as a 404 - Make sure you are running in a folder with `docs.json`
