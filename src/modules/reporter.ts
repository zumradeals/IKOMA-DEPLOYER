import * as fs from 'fs/promises';
import * as path from 'path';
import { ReleaseReport } from '../types.js';

export class Reporter {
  static async writeReport(appSlug: string, releaseId: string, report: ReleaseReport): Promise<string> {
    const reportDir = path.join(process.cwd(), 'reports', appSlug, releaseId);
    await fs.mkdir(reportDir, { recursive: true });

    const jsonPath = path.join(reportDir, 'release.report.json');
    const mdPath = path.join(reportDir, 'release.report.md');

    // Redact secrets (best effort)
    const redactedReport = JSON.parse(JSON.stringify(report, (key, value) => {
      if (typeof value === 'string' && (key.toLowerCase().includes('key') || key.toLowerCase().includes('token') || key.toLowerCase().includes('secret'))) {
        return '[REDACTED]';
      }
      return value;
    }));

    await fs.writeFile(jsonPath, JSON.stringify(redactedReport, null, 2));

    const mdContent = `
# Release Report: ${releaseId}
- **App**: ${report.app.app_slug}
- **Status**: ${report.status}
- **Git URL**: ${report.app.git_url}
- **Ref**: ${report.app.ref}
- **Commit**: ${report.app.commit_hash || 'N/A'}

## Timeline
- **Started**: ${report.timeline.started_at}
- **Ended**: ${report.timeline.ended_at}
- **Duration**: ${report.timeline.duration_ms}ms

## Steps
${report.steps.map((s, i) => `${i + 1}. ${s.tool || 'Unknown'}: ${s.success ? '✅' : '❌'}`).join('\n')}

## Endpoints
- **App URL**: ${report.endpoints.app_url || 'N/A'}
- **Supabase URL**: ${report.endpoints.supabase_url || 'N/A'}

${report.error ? `## Error\n- **Code**: ${report.error.code}\n- **Message**: ${report.error.message}\n- **Hint**: ${report.error.hint}` : ''}
    `;

    await fs.writeFile(mdPath, mdContent.trim());

    return reportDir;
  }
}
