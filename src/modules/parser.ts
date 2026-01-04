import { ManifestSchema, Manifest } from '../types.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export class Parser {
  static async validateManifest(manifestPath: string, repoPath: string): Promise<{ valid: boolean; errors: string[]; manifest?: Manifest }> {
    const errors: string[] = [];
    let manifest: Manifest | undefined;

    try {
      const content = await fs.readFile(manifestPath, 'utf-8');
      const json = JSON.parse(content);
      
      const result = ManifestSchema.safeParse(json);
      if (!result.success) {
        errors.push(...result.error.issues.map((e: any) => `${e.path.join('.')}: ${e.message}`));
      } else {
        manifest = result.data;
        
        // Additional checks
        if (manifest.supabase.enabled) {
          const supabasePath = path.join(repoPath, 'supabase');
          try {
            await fs.access(supabasePath);
          } catch {
            errors.push("supabase/ folder is missing but supabase.enabled is true");
          }
        }
      }
    } catch (e: any) {
      errors.push(`Failed to read or parse manifest: ${e.message}`);
    }

    return {
      valid: errors.length === 0,
      errors,
      manifest
    };
  }
}
