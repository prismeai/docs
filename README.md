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

Install our Github App to auto propagate changes from your repo to your deployment. Changes will be deployed to production automatically after pushing to the default branch. Find the link to install on your dashboard. 

### Deploying from GitLab

The GitLab copy of this repository ([prisme.ai/docs](https://gitlab.com/prisme.ai/docs)) runs `.gitlab-ci.yml`:

- **`validate`** and **`broken-links`** run `mint validate` and `mint broken-links` on every merge request and on `main`. They do not block yet, because `main` still has errors; make them blocking (`allow_failure: false`) once `main` passes.
- **`deploy`** runs on `main` and calls the Mintlify API (`.gitlab/ci/mintlify-deploy.mjs`). It waits for the build and fails the pipeline if Mintlify fails.

To turn on deployment from GitLab:

1. In the Mintlify dashboard, **Git Settings**: connect GitLab with the project ID and a project access token (role Maintainer, scopes `api` and `read_api`), branch `main`. Mintlify builds from this source, so do this first: until then the API redeploys the GitHub repository.
2. In GitLab, **Settings > CI/CD > Variables**: add `MINTLIFY_API_KEY` (admin API key, masked and protected) and `MINTLIFY_PROJECT_ID` (both from the dashboard's **API keys** page). The `deploy` job only runs when both are set.
3. In GitLab, **Settings > Webhooks**: add `https://leaves.mintlify.com/gitlab-webhook` with the dashboard's webhook token as **Secret token**, and tick **Merge request events** only, for preview deployments. Leave **Push events** off: the `deploy` job already deploys `main`, and the webhook would deploy it a second time, outside the pipeline.
4. Uninstall the Mintlify GitHub App from the GitHub repository.

### Previewing a merge request

In a merge request pipeline, play the manual **`pages`** job. It exports the docs as a static site (`mint export`) and publishes it on this project's GitLab Pages site, https://docs-0c2bd9.gitlab.io, visible to project members only. The merge request then shows it as the `preview` environment (**View app**).

The project's GitLab plan has a single Pages site, so a preview replaces the one before it: the `preview` environment shows which merge request was published last. The export takes about four minutes. The preview stays online until the next one replaces it.

### Merging the docs with their code

A docs merge request that documents a code change names the code merge requests on a `Code:` line of its description, with full references or URLs:

```
Code: gogowego-devsecops/dev/apps!123, https://gitlab.com/prisme.ai/prisme.ai/-/merge_requests/456
```

The `merge-linked-docs` job (`.gitlab/ci/merge-linked-docs.mjs`) runs on `dev`. It goes through the open merge requests into `dev` that have a `Code:` line:

- a code merge request is still open: nothing happens;
- every code merge request is merged: the docs merge request is merged into `dev`;
- a code merge request is closed or unreadable, or the docs merge request is a draft or cannot be merged: the job leaves a note on it, once per commit, and leaves it open.

It runs when a code repository triggers it after a merge, on a schedule twice a day, and from **Build > Pipelines > Run pipeline** on `dev` (add `DRY_RUN` = `1` to see what it would do without changing anything).

Setup:

1. **Settings > CI/CD > Variables**: add `DOCS_MERGE_TOKEN`, masked and protected, a token with scope `api` of an account that is Maintainer of this project (`dev` is protected) and can read the code projects (`Prismy-release`).
2. **Settings > CI/CD > Variables**: set the minimum role to use pipeline variables to Maintainer, so a trigger token cannot change what the job runs.
3. **Build > Pipeline schedules**: a schedule on `dev`, for example `0 8,14 * * 1-5` (Europe/Paris).
4. **Settings > CI/CD > Pipeline trigger tokens**: create a token, and store it in each code repository (or its group) as `DOCS_TRIGGER_TOKEN`, masked and protected. Then add this job to the code repository's `.gitlab-ci.yml`:

   ```yaml
   docs-merge-linked:
     stage: .post
     needs: []
     image: curlimages/curl:8.11.1
     rules:
       - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH && $CI_PIPELINE_SOURCE == "push" && $DOCS_TRIGGER_TOKEN
     allow_failure: true
     script:
       - curl --fail --silent --show-error -X POST -F "token=$DOCS_TRIGGER_TOKEN" -F ref=dev https://gitlab.com/api/v4/projects/88542754/trigger/pipeline
   ```

#### Troubleshooting

- Mintlify dev isn't running - Run `mintlify install` it'll re-install dependencies.
- Page loads as a 404 - Make sure you are running in a folder with `docs.json`
