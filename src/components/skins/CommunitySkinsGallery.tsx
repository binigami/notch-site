import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Check, Copy, Download, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import {
  ALL_SURFACES,
  COMMUNITY_SKIN_PACKS,
  PACK_FILTER_CATEGORIES,
  SURFACE_LABELS,
  type CommunitySkinPack,
  type PackFilterCategory,
  type SkinSurface,
} from '../../lib/skins/communityPacks';

function VerifyDownloadedPack({pack}: {pack: CommunitySkinPack}) {
  const input=useRef<HTMLInputElement>(null);
  const generation=useRef(0);
  const [result,setResult]=useState('');
  async function verify(event: ChangeEvent<HTMLInputElement>) {
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value='';
    if (!file) return;
    const request=++generation.current;
    if (file.size!==pack.bytes) {
      setResult('Mismatch: this file has a different size. Do not import it as this pack.');
      return;
    }
    setResult('Checking SHA-256…');
    try {
      // Size matches the bounded catalog bytes before any file is buffered.
      // This is strictly local: no upload, CDN, network or executable parsing.
      if (!globalThis.crypto?.subtle) throw new Error('Secure context required');
      const digest=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
      const hex=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
      if (request===generation.current) setResult(hex===pack.sha256
        ? 'Verified: SHA-256 matches the published catalog.'
        : 'Mismatch: SHA-256 does not match. Do not import this file as this pack.');
    } catch {
      if(request===generation.current) setResult('Could not verify locally. Use HTTPS or compare the published digest with your system SHA-256 tool.');
    }
  }
  return <>
    <input ref={input} type="file" accept=".startskin" hidden onChange={verify}/>
    <button className="btn pack-verify-btn" type="button" onClick={()=>input.current?.click()}
      aria-label={`Verify downloaded file for ${pack.name}`}><ShieldCheck size={15} aria-hidden="true"/> Verify downloaded file</button>
    <span className="pack-verify-result" role="status" aria-live="polite">{result}</span>
  </>;
}

export default function CommunitySkinsGallery() {
  const [category, setCategory] = useState<PackFilterCategory>('all');
  const [surface, setSurface] = useState<'all' | SkinSurface>('all');
  const [failedId, setFailedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visiblePacks = useMemo(() => {
    return COMMUNITY_SKIN_PACKS.filter((pack) => {
      const catOk = category === 'all' || pack.filterCategory === category;
      const surfOk = surface === 'all' || pack.surfaces.includes(surface);
      return catOk && surfOk;
    });
  }, [category, surface]);

  async function copyHash(pack: CommunitySkinPack) {
    try {
      setFailedId(null);
      await navigator.clipboard.writeText(pack.sha256);
      setCopiedId(pack.id);
      setTimeout(() => {
        setCopiedId((cur) => (cur === pack.id ? null : cur));
      }, 2200);
    } catch {
      setFailedId(pack.id);
      setCopiedId(null);
    }
  }

  return (
    <section className="pack-hub" aria-labelledby="community-packs-heading">
      <div className="pack-hub-head">
        <div>
          <p className="eyebrow">
            <i className="skin-mark" /> OFFICIAL .STARTSKIN PACKS / SCHEMA V1
          </p>
          <h2 id="community-packs-heading">Curated desktop packs.</h2>
          <p className="pack-hub-lead">
            These SHA-256 verified <code>.startskin</code> archives use legacy slot names. Filters reflect the original manifests. Check compatibility in Settings before applying a pack.
          </p>
        </div>
        <div className="pack-trust-pill">
          <ShieldCheck size={16} aria-hidden="true" />
          <span>100% declarative · Zero JS execution</span>
        </div>
      </div>

      <div className="pack-filter-bar">
        <div className="pack-filter-group" role="group" aria-label="Filter community packs by category">
          {PACK_FILTER_CATEGORIES.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className="pack-pill"
              aria-pressed={category === opt.value}
              aria-label={opt.ariaLabel ?? opt.label}
              onClick={() => setCategory(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="pack-surface-filter" role="group" aria-label="Filter community packs by surface">
          <span className="pack-filter-label">
            <Layers size={13} aria-hidden="true" /> Surface
          </span>
          <button
            type="button"
            className="pack-surface-chip"
            aria-pressed={surface === 'all'}
            aria-label="All surfaces"
            onClick={() => setSurface('all')}
          >
            All slots
          </button>
          {ALL_SURFACES.map((s) => (
            <button
              key={s}
              type="button"
              className="pack-surface-chip"
              aria-pressed={surface === s}
              onClick={() => setSurface(s)}
            >
              {SURFACE_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      <div className="pack-grid">
        {visiblePacks.map((pack) => {
          const isCopied = copiedId === pack.id;
          return (
            <article
              className="pack-card"
              key={pack.id}
              style={{
                ['--pack-accent' as string]: pack.palette.accent,
                ['--pack-bg' as string]: pack.palette.surface_bg,
                ['--pack-border' as string]: pack.palette.surface_border,
                ['--pack-glow' as string]: pack.palette.glow,
              }}
            >
              <div className="pack-preview" aria-hidden="true">
                <div className="pack-preview-glow" />
                <div className="pack-preview-notch">
                  <span className="pack-notch-dot" />
                  <span className="pack-notch-pill" />
                  <span className="pack-notch-bars">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
                <div className="pack-preview-dock">
                  <span className="pack-dock-ring">
                    <i />
                  </span>
                </div>
                <div className="pack-preview-meta">
                  <span>{pack.category}</span>
                  <span>v{pack.version} · {pack.bytes} B</span>
                </div>
              </div>

              <div className="pack-body">
                <div className="pack-title-row">
                  <div>
                    <span className="pack-author">{pack.author}</span>
                    <h3>{pack.name}</h3>
                  </div>
                  <div className="pack-swatches" aria-label={`${pack.name} color palette`}>
                    <span
                      className="pack-swatch"
                      title={`Accent: ${pack.palette.accent}`}
                      style={{ background: pack.palette.accent }}
                    />
                    <span
                      className="pack-swatch"
                      title={`Surface: ${pack.palette.surface_bg}`}
                      style={{ background: pack.palette.surface_bg }}
                    />
                    <span
                      className="pack-swatch"
                      title={`Glow: ${pack.palette.glow}`}
                      style={{ background: pack.palette.glow }}
                    />
                  </div>
                </div>

                <p className="pack-desc">{pack.description}</p>

                <p className="pack-surfaces" aria-label="Supported surfaces">
                  {pack.surfaces.map((s) => SURFACE_LABELS[s]).join(' · ')}
                </p>

                <div className="pack-footer">
                  <code style={{overflowWrap:'anywhere',userSelect:'all',fontSize:'0.8rem'}}>{pack.sha256}</code>
                  {failedId === pack.id && <span role="alert">Copy failed. Select the full SHA-256 above and copy it manually.</span>}
                  <button
                    type="button"
                    className="pack-hash-btn"
                    onClick={() => copyHash(pack)}
                    title={`Copy SHA-256 for ${pack.filename}: ${pack.sha256}`}
                    aria-label={`Copy SHA-256 checksum for ${pack.name}`}
                  >
                    <span className="pack-hash-code">
                      SHA-256
                    </span>
                    <span className="pack-hash-state">
                      {isCopied ? (
                        <>
                          <Check size={13} aria-hidden="true" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy size={13} aria-hidden="true" /> Copy
                        </>
                      )}
                    </span>
                  </button>

                  <a
                    className="btn btn-primary pack-download-btn"
                    href={pack.downloadHref}
                    download={pack.filename}
                  >
                    <Download size={15} aria-hidden="true" /> Download .startskin
                  </a>
                  <VerifyDownloadedPack pack={pack}/>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="pack-howto" aria-labelledby="pack-howto-heading">
        <div className="pack-howto-head">
          <p className="eyebrow">HOW TO INSTALL &amp; MIX-AND-MATCH</p>
          <h3 id="pack-howto-heading">Three steps from download to desktop.</h3>
        </div>
        <ol className="pack-howto-steps">
          <li>
            <span className="pack-step-num">01</span>
            <h4>Download <code>.startskin</code></h4>
            <p>Grab any curated pack above, then use Verify downloaded file to compare its SHA-256 locally; no upload needed.</p>
          </li>
          <li>
            <span className="pack-step-num">02</span>
            <h4>Import in Settings</h4>
            <p>Open <strong>JugaadOS Settings → Skins → Import .startskin</strong>. Archives are validated and installed atomically.</p>
          </li>
          <li>
            <span className="pack-step-num">03</span>
            <h4>Mix &amp; Match 8 Slots</h4>
            <p>Mix compatible slots individually. Closed and Expanded Notch now have separate settings, as do Taskbar and Start Menu.</p>
          </li>
        </ol>
      </div>

      <aside className="pack-spec-banner" aria-label="Creator security specification">
        <div className="pack-spec-title">
          <Sparkles size={18} aria-hidden="true" />
          <div>
            <h3>100% declarative &amp; sandboxed (zero JavaScript execution)</h3>
            <p>
              Every <code>.startskin</code> file is a standard ZIP archive containing only a schema-validated{' '}
              <code>manifest.json</code> and static media under <code>assets/</code>.
            </p>
          </div>
        </div>
        <dl className="pack-spec-grid">
          <div>
            <dt>Allowed assets</dt>
            <dd>PNG, WebP, JPG, GIF, MP4, WebM, sanitized static SVG &amp; safe Lottie JSON</dd>
          </div>
          <div>
            <dt>Strictly blocked</dt>
            <dd>Scripts, CSS, HTML, active SVG, symlinks and path traversal</dd>
          </div>
          <div>
            <dt>Hard limits</dt>
            <dd>64 MiB archive · 48 entries · strict hex/rgb token sanitizer</dd>
          </div>
        </dl>
      </aside>
    </section>
  );
}
