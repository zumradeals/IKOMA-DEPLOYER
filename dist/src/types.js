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
