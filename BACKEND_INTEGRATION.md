# Connecting a real backend

This is a migration guide, not deployed infrastructure. Today the site is a static gallery, and its account, favorites and submission queue are local previews. A user can alter all browser state. **Never migrate a preview ID, email, favorite count, draft owner, status or role as proof of identity, ownership or approval.**

## 1. Define the boundary before introducing credentials

Keep `src/lib/auth/adapter.ts` and `src/lib/skins/repository.ts` as the UI-facing contracts. Implement production adapters that call a same-origin `/api/` service. On page bootstrap, hydrate the adapter’s cached profile from `GET /api/session` and notify subscribers; UI reads see that cache, not a token. Resolve favorite/draft ownership on the server from the authenticated session, not a profile ID argument. For global public pack pages, either rebuild static routes when moderation publishes a version or explicitly introduce server rendering. A runtime API does not by itself generate new static URLs.

Use separate development, staging and production databases, storage buckets, cookie scopes and OAuth registrations. Put secrets in the hosting provider’s server-side secret manager; never expose them through Astro’s public environment variables or commit filled-in env files. Start with read-only gallery reads, enable real identity next, enable mutations after policy tests pass, then explicitly retire the local-preview labels. Provide an opt-in JSON import for drafts; validate them again as new submissions.

## 2. Model ownership and prepare every query

Example PostgreSQL core below; generate opaque IDs on the server. For D1 use TEXT UUIDs, ISO UTC timestamps or integer times, INTEGER sizes and explicit foreign keys/transaction semantics. Manage versioned migrations outside the website bundle. Keep report content, drafts and staging keys private.

```sql
CREATE TABLE users (
  id uuid PRIMARY KEY, created_at timestamptz NOT NULL DEFAULT now(),
  display_name text NOT NULL CHECK (length(display_name) BETWEEN 1 AND 80)
);
CREATE TABLE identities (
  provider text NOT NULL CHECK (provider IN ('google','github','email')),
  provider_subject text NOT NULL, user_id uuid NOT NULL REFERENCES users(id),
  PRIMARY KEY (provider, provider_subject)
);
CREATE TABLE skins (
  id uuid PRIMARY KEY, owner_id uuid NOT NULL REFERENCES users(id),
  slug text NOT NULL UNIQUE, title text NOT NULL,
  visibility text NOT NULL CHECK (visibility IN ('private','listed','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE skin_versions (
  id uuid PRIMARY KEY, skin_id uuid NOT NULL REFERENCES skins(id),
  version text NOT NULL, manifest jsonb NOT NULL, storage_key text NOT NULL UNIQUE,
  byte_size bigint NOT NULL CHECK (byte_size > 0),
  sha256 char(64) NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  state text NOT NULL CHECK (state IN ('pending','approved','rejected','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(), UNIQUE (skin_id, version)
);
CREATE TABLE favorites (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skin_id uuid NOT NULL REFERENCES skins(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, skin_id)
);
CREATE TABLE reports (
  id uuid PRIMARY KEY, reporter_id uuid NOT NULL REFERENCES users(id),
  skin_version_id uuid NOT NULL REFERENCES skin_versions(id),
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 1000),
  state text NOT NULL CHECK (state IN ('open','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
```

**100% parameterized/prepared queries.** Bind every value, including pagination cursors and IDs. Never build SQL with string interpolation or client-provided column names. Select among fixed queries for a small allowlist of sort modes. Use separate least-privilege DB roles; row-level security is an extra safeguard on Postgres/Supabase, not a substitute for session and ownership checks. A status change, storage pointer and moderation audit event should commit atomically.

Example: a normal user can rename only a skin they own. The authenticated owner comes from the server session; handle a zero-row result without leaking another user’s data.

```ts
await db.query(
  'UPDATE skins SET title = $1 WHERE id = $2 AND owner_id = $3 RETURNING id',
  [validatedTitle, validatedSkinId, session.userId]
);
```

## 3. Build server-side identity and private sessions

1. A same-origin start endpoint selects a configured Google or GitHub provider. Validate the return destination against a small set of site-local routes. Generate one-time state and a PKCE challenge with an established OAuth library; store state and verifier server-side with a short expiry. For Google OIDC also bind a nonce.
2. Redirect to the provider, then handle **only** its registered HTTPS callback on the server. Verify state, expiry, one-time use and provider; exchange the code server-side. For Google validate issuer, audience, signature, expiry and nonce via the provider’s supported library. For GitHub resolve the authenticated provider ID through its official API. Identify by provider plus stable subject, **not display name or email alone**. Account linking needs explicit fresh authentication on both identities.
3. Create a random opaque session identifier; store only its protected server-side representation, user ID, issue/expiry and revocation state in the session store. Rotate on sign-in and privilege changes. Set a host-only cookie such as `__Host-session` with `Path=/; HttpOnly; Secure; SameSite=Lax`, no Domain attribute. No access tokens, refresh tokens or real session IDs in local/session storage. Sign-out revokes the session and clears the cookie.
4. Enforce CSRF protection on every state-changing route (including sign-out): compare the request Origin to an explicit production allowlist and require a session-bound CSRF token. Do not mutate on GET. Enforce strict body schema/size and content types, rate limits, idempotency on retried writes and server-side record ownership. Return 401 for a missing/expired session, 403 when authenticated but forbidden. Do not log credentials or private manifests.
5. For real email/password accounts, use a maintained identity provider or audited auth service with password reset, verification, rate limits and abuse monitoring. Never repurpose the local preview password field as a data store. Test account deletion, session expiry and cross-account isolation before release.

## 4. Upload to quarantine, publish only verified immutable bytes

- Authenticated `POST /api/upload-intents` checks quotas, size ceiling, target format and declared MIME; issue a short-lived, single-object R2/S3 upload grant to a random quarantine key. Restrict allowed upload method, length and content type when provider supports it. Enforce actual size at ingest/finalization regardless of signatures or client headers. Keep buckets private and disable listing. Add account/IP rate limits, per-user storage caps and automatic quarantine expiry.
- Finalization rechecks ownership of the intent, object size, actual file type and state before parsing. Stream to an isolated bounded worker with no network, strict memory/time/disk limits and a capped output size. Set compressed, expanded, per-entry, ratio and count limits. Accept only the exact entry allowlist. Reject absolute/drive/UNC paths, traversal, ambiguous normalized/case-colliding names, links, duplicates, nested/encrypted archives and unsupported compression before extracting. The browser’s v1 manifest-only format does not need extraction of arbitrary assets.
- Validate the canonical UTF-8 manifest with `public/schemas/skin-manifest.schema.json` in a trusted server implementation and check platform, format version and ownership. No scripts, executable templates, remote URLs or arbitrary CSS. Sniff optional images, bound dimensions/bytes, decode safely and re-encode into PNG/WebP/JPEG to remove hidden metadata. Do not accept SVG or route any user upload through Astro’s build-time SVG optimizer. Future asset types need a new versioned contract.
- Compute SHA-256 on the server over the **exact final downloadable bytes**, record size/digest for an immutable version, then copy approved bytes to a new immutable storage key. Do not trust client hashes, overwrite an approved key or serve quarantine objects. Quarantine, validation, moderation and publication are separate states. Do not list a version until its metadata and object are committed and readable.
- Serve downloads from a separate cookie-less origin without same-site session scope (ideally a different registrable domain). Send a fixed allowlisted Content-Type, `Content-Disposition: attachment` with a safe generated filename, `X-Content-Type-Options: nosniff` and suitable cache policy. Attachments do not need broad CORS. If a delivery path starts serving images or APIs to the main UI, allow only the required origin, methods and headers and narrow the corresponding CSP directive. Do not use a wildcard to make previews work.
- On withdrawal, unlist metadata, invalidate delivery or revoke signed links, and retain a private audit record subject to retention policy. Downloads already saved on devices cannot be recalled. Give users reporting and deletion channels before inviting community submissions.

## 5. Moderation is a separate trust zone

There is intentionally **no admin route** in this website. A hidden path, client role flag or disabled button would secure nothing. Host any future moderation surface separately. Require server-enforced roles, verified MFA and optionally Cloudflare Access for every moderator operation; validate the access assertion server-side instead of trusting a header added by a client. RBAC authorization and current session checks must run **before loading protected records or mutating anything** (401/403). Approval moves a quarantined version through defined transitions only; never permit ordinary users to set moderation status. Audit actor, action, resource, timestamp and reason in a restricted immutable log. Provide rollback and test access revocation.

## 6. Carry the web policy forward

The static release’s source of truth is `public/_headers`. `script-src 'self'` does not allow inline JavaScript, runtime string compilation or remote plugins. The small blocking theme loader and all fonts are local. The build step moves any framework-generated executable inline scripts into same-origin files; it never rewrites the CSP to let them run. `style-src 'self' 'unsafe-inline'` allows local CSS plus per-element styles used by animation and validated custom properties; it gives **no** permission to execute scripts. Client-entered strings do not become style sheets, markup or URLs. With HTTPS hosting, additionally configure HSTS appropriately for the production domain. If a future provider integration needs a policy change, scope it to the exact feature and retest both themes with real response headers.

**Dependency maintenance:** at v1 verification, the npm audit for the pinned graph reported four moderate package entries (zero high/critical) through Astro’s build-time SVG optimizer chain, including SVGO, css-select and css-what. The affected path processes trusted project SVGs at build time, not uploaded PNG/WebP/JPEG or manifest data. This reduces exposure; it does not erase the advisory. Recheck via `npm audit` during upgrades, review the upstream fix and rebuild/test on a compatible release rather than forcing a transitive major version. Never introduce customer-uploaded SVG into this pipeline.

## Release gates for a connected site

- Real identities isolated from preview profiles; create/read/update/delete checks verified with two accounts and a signed-out browser.
- Tampered, oversized and unsupported files rejected without publication; aborted/duplicate intents safely expire; no private objects exposed.
- Sign-out, expiry, recovery, CSRF rejection and moderation permissions tested; logs verified free of credentials and personal manifests.
- SHA-256 of an actual downloaded version matches stored metadata; static page and API do not advertise missing artifacts.
- Production CSP, accessibility, rate limits, backup/restore, emergency unlisting and public privacy/retention practices verified before enabling the first real submission.
