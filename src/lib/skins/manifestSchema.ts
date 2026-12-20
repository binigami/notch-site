import { z } from 'zod';
// Keep validation independent of dynamic code generation under script-src self.
z.config({jitless:true});

// Deliberately data-only: no executable templates, asset paths, URIs or CSS strings.
// Kept in lockstep with the downloadable contract by scripts/verify-skins.mjs.
export const TARGETS = ['notch', 'island', 'dock', 'live_video', 'pack'] as const;
export const TARGET_LABELS = {
  notch: 'Notch', island: 'Island', dock: 'Floating Dock', live_video: 'Live Video', pack: 'Packs',
} as const;
export const targetLabels = TARGET_LABELS;
export type SkinTarget = typeof TARGETS[number];
const semver = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*))*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
// A period in prose must end a sentence. Domain names and protocol syntax cannot be hidden in copy.
export const manifestSchema = z.strictObject({
  schemaVersion: z.literal(1),
  title: z.string().min(1).max(64).regex(/^[A-Za-z0-9](?:[A-Za-z0-9 '-]*[A-Za-z0-9])?$/),
  slug: z.string().min(1).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  target: z.enum(TARGETS),
  description: z.string().min(1).max(280).regex(/^[A-Za-z0-9](?:[A-Za-z0-9 ,'!?-]|\.(?= |$))*$/),
  version: z.string().min(5).max(48).regex(semver),
  tags: z.array(z.string().min(1).max(24).regex(/^[a-z0-9]+(?:[ -][a-z0-9]+)*$/)).max(6),
  accent: z.string().length(7).regex(/^#[0-9a-fA-F]{6}$/),
  compatibility: z.strictObject({platform:z.literal('windows-11'), shellApi:z.literal(1)}),
});
export type SkinManifest = z.infer<typeof manifestSchema>;
