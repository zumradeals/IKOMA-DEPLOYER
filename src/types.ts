import { z } from 'zod';

export const ManifestSchema = z.object({
  ikoma: z.object({
    contract_version: z.literal("1.0")
  }),
  app_slug: z.string(),
  git_url: z.string().url(),
  ref: z.string(),
  type: z.enum(["docker-compose", "dockerfile"]),
  service: z.string(),
  port: z.number(),
  domain: z.string().nullable(),
  healthcheck: z.string(),
  supabase: z.object({
    enabled: z.boolean(),
    functions: z.array(z.string()).optional()
  }),
  env: z.object({
    required: z.array(z.string())
  })
});

export type Manifest = z.infer<typeof ManifestSchema>;

export interface ReleaseReport {
  release_id: string;
  status: 'LIVE' | 'FAILED';
  app: {
    app_slug: string;
    git_url: string;
    ref: string;
    commit_hash: string | null;
  };
  timeline: {
    started_at: string;
    ended_at: string;
    duration_ms: number;
  };
  steps: any[];
  env_check: {
    mode: 'S1';
    required_keys: string[];
    missing_keys: string[];
  };
  endpoints: {
    app_url: string | null;
    supabase_url: string | null;
  };
  error: {
    code: string;
    message: string;
    hint: string;
  } | null;
}
