# Releasing claudeline

`claudeline` publishes to npm with **OIDC trusted publishing** — there is
**no `NPM_TOKEN`** to create, store, or rotate. Each publish authenticates with a
short-lived, workflow-scoped credential minted by GitHub Actions' OIDC. The
pipeline mirrors the hardened `arcasilesgroup/ai-engineering` release pattern.

## Security properties

| Control | How |
|---|---|
| No long-lived secret | OIDC trusted publishing — nothing to leak or expire |
| Supply-chain pinning | every action pinned to a full commit SHA |
| Least privilege | `contents: read` by default; `id-token`/`attestations`/`contents: write` granted per job |
| Build once | one `build` job packs the tarball; `publish-npm` ships that exact artifact |
| Provenance | npm registry provenance (auto via OIDC) for the package; GitHub build-provenance attestations for the binaries |
| No concurrent releases | `concurrency` group keyed on the tag |
| Gated publish | the `npm` GitHub Environment carries deployment protection rules |

## Moving from `@arcasilesgroup/claudeline`

Public Arcasiles packages live on npmjs.com under the `@arcasiles` scope; the
`@arcasilesgroup` scope is reserved for private packages on GitHub Packages. A
project that routes `@arcasilesgroup` to GitHub Packages cannot install an
npmjs-only `@arcasilesgroup` package, so `claudeline` moved to
`@arcasiles/claudeline` at `0.5.0`. The binary name (`claudeline`) and the GitHub
repository did not change.

These are one-time maintainer steps, in order. They happen on npmjs.com and in
the Actions UI — no workflow performs them, and the repo never stores a token.

1. **Bootstrap-publish the new name from an interactive login.** npm refuses to
   configure a trusted publisher for a package that does not exist yet, so the
   first version has to go out with a human-held credential, published from the
   repository (not from a CI runner):

   ```bash
   git switch --detach v0.5.0     # the version being bootstrapped
   bun install --frozen-lockfile
   npm login                      # interactive + MFA; nothing is written to repo secrets
   npm publish --access public    # prepublishOnly runs the tests, typecheck and build
   npm logout
   ```

2. **Configure the trusted publisher within 2 days.** Open
   `https://www.npmjs.com/package/@arcasiles/claudeline/access`, then under
   **Trusted Publisher** choose **GitHub Actions** and set:

   - Organization / user: `arcasilesgroup`
   - Repository: `claudeline`
   - Workflow filename: `release.yml`
   - Environment: `npm`

   Save. From here on the package publishes over OIDC only.

3. **Run the release workflow** (`.github/workflows/release.yml`) for the next
   tag. This is the first automated publish of the new name and proves the OIDC
   path end to end.

4. **Require MFA for publishing:**

   ```bash
   npm access set mfa=publish @arcasiles/claudeline
   ```

5. **Deprecate the old package** so existing installs are told where it went:

   ```bash
   npm deprecate @arcasilesgroup/claudeline "Moved to @arcasiles/claudeline: npm uninstall -g @arcasilesgroup/claudeline && npm install -g @arcasiles/claudeline"
   ```

Users switch with:

```bash
npm uninstall -g @arcasilesgroup/claudeline
npm install -g @arcasiles/claudeline
```

## One-time setup

The remaining wiring is repository-side and outlives any single package name.
The trusted-publisher configuration for `@arcasiles/claudeline` is step 2 of the
[move above](#moving-from-arcasilesgroupclaudeline).

### 1. Create the `npm` GitHub Environment

Repo **Settings → Environments → New environment → `npm`**. Optionally add
required reviewers or restrict it to release tags. The `publish-npm` job targets
this environment, so its protection rules gate every publish.

### 2. Remove the stale secret

Once a release has published successfully via OIDC, delete the old token:
`Settings → Secrets and variables → Actions → NPM_TOKEN → Remove`.

### 3. SonarCloud token

The `SonarCloud` workflow (`.github/workflows/sonar.yml`) is fail-loud by
purpose: a missing or rejected token turns the required check red rather than
silently skipping analysis. It reads one repo secret, `SONAR_TOKEN`, and the
project identity from `sonar-project.properties`:

| Setting | Value |
|---|---|
| `sonar.projectKey` | `arcasilesgroup_claudeline` |
| `sonar.organization` | `arcasilesgroup` |
| Secret | `SONAR_TOKEN` — sonarcloud.io → My Account → Security → generate token |

Rotate it with `gh secret set SONAR_TOKEN` (or repo **Settings → Secrets and
variables → Actions**). A revoked, expired or under-scoped token is surfaced by
the scanner as

```text
Failed to query JRE metadata: GET https://api.sonarcloud.io/analysis/jres… failed with HTTP 403 Forbidden
```

before any analysis runs — the fix is a fresh token, not a config change. Keep
the keys above as they are when the package name changes: the npm package name
is not part of the SonarCloud project identity.

## Cutting a release

1. Bump `version` in `package.json` (the `VERSION` constant is sourced from it).
2. Move the `[Unreleased]` CHANGELOG section under the new `[x.y.z]` heading.
3. Merge to `main`.
4. Publish a GitHub Release with tag `vX.Y.Z` (must equal `package.json`).

The release event triggers `release.yml`:

- **build** — tests, typecheck, bundle, `npm pack`, SHA256, upload artifact.
- **publish-npm** — OIDC publish of the packed tarball (provenance automatic).
- **binaries** — cross-compiled binaries (darwin/linux/windows), each with a
  build-provenance attestation and a `.sha256`, uploaded to the Release.

The publish job runs on Node 22 with npm upgraded to the latest release; npm
trusted publishing requires Node >= 22.14.0 and npm >= 11.5.1.

### Recovery / re-publish

Use **Run workflow** (`workflow_dispatch`) on the Release workflow and pass the
tag (e.g. `v0.5.1`) to re-run a release without re-cutting the GitHub Release.

## Verifying a published release

```bash
npm view @arcasiles/claudeline version
npm view @arcasiles/claudeline dist.attestations   # provenance present
gh attestation verify claudeline-linux-x64 --repo arcasilesgroup/claudeline
```
