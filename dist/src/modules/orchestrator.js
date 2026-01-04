import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { Reporter } from "./reporter.js";
export class Orchestrator {
    config;
    client = null;
    constructor(config) {
        this.config = config;
    }
    async getClient() {
        if (this.client)
            return this.client;
        this.client = new Client({
            name: "ikoma-deployer",
            version: "1.0.0"
        }, {
            capabilities: {}
        });
        if (this.config.transport === 'stdio') {
            const [cmd, ...args] = this.config.cmd.split(' ');
            const transport = new StdioClientTransport({
                command: cmd,
                args: args
            });
            await this.client.connect(transport);
        }
        else {
            throw new Error("HTTP transport not implemented in this version");
        }
        return this.client;
    }
    async deploy(manifest) {
        const releaseId = `rel_${new Date().toISOString().replace(/[-:T]/g, '_').split('.')[0]}_${Math.random().toString(36).substring(2, 8)}`;
        const startedAt = new Date().toISOString();
        const report = {
            release_id: releaseId,
            status: 'FAILED',
            app: {
                app_slug: manifest.app_slug,
                git_url: manifest.git_url,
                ref: manifest.ref,
                commit_hash: null
            },
            timeline: {
                started_at: startedAt,
                ended_at: '',
                duration_ms: 0
            },
            steps: [],
            env_check: {
                mode: 'S1',
                required_keys: manifest.env.required,
                missing_keys: []
            },
            endpoints: {
                app_url: manifest.domain ? `https://${manifest.domain}` : null,
                supabase_url: null
            },
            error: null
        };
        try {
            const client = await this.getClient();
            // Step 1: repo.clone
            const cloneResult = await client.callTool({
                name: "repo.clone",
                arguments: {
                    release_id: releaseId,
                    app_slug: manifest.app_slug,
                    git_url: manifest.git_url,
                    ref: manifest.ref
                }
            });
            report.steps.push({ tool: 'repo.clone', success: cloneResult.success });
            if (!cloneResult.success)
                throw new Error(cloneResult.message || "Clone failed");
            report.app.commit_hash = cloneResult.details?.commit_hash;
            // Step 2: supabase.ensure
            if (manifest.supabase.enabled) {
                const sbEnsure = await client.callTool({
                    name: "supabase.ensure",
                    arguments: {
                        release_id: releaseId,
                        app_slug: manifest.app_slug
                    }
                });
                report.steps.push({ tool: 'supabase.ensure', success: sbEnsure.success });
                if (!sbEnsure.success)
                    throw new Error(sbEnsure.message || "Supabase ensure failed");
            }
            // Step 3: supabase.apply
            if (manifest.supabase.enabled) {
                const sbApply = await client.callTool({
                    name: "supabase.apply",
                    arguments: {
                        release_id: releaseId,
                        app_slug: manifest.app_slug,
                        project_path: `/srv/apps/${manifest.app_slug}/src`,
                        functions: manifest.supabase.functions || []
                    }
                });
                report.steps.push({ tool: 'supabase.apply', success: sbApply.success });
                if (!sbApply.success)
                    throw new Error(sbApply.message || "Supabase apply failed");
            }
            // Step 4: release.deploy
            const deployResult = await client.callTool({
                name: "release.deploy",
                arguments: {
                    release_id: releaseId,
                    app_slug: manifest.app_slug,
                    project_path: `/srv/apps/${manifest.app_slug}/src`,
                    type: manifest.type,
                    service: manifest.service,
                    port: manifest.port,
                    domain: manifest.domain,
                    healthcheck: manifest.healthcheck,
                    env_required: manifest.env.required
                }
            });
            report.steps.push({ tool: 'release.deploy', success: deployResult.success });
            if (!deployResult.success)
                throw new Error(deployResult.message || "Deploy failed");
            report.status = 'LIVE';
        }
        catch (e) {
            report.error = {
                code: 'DEPLOY_ERROR',
                message: e.message,
                hint: 'Check MCP server logs for details'
            };
        }
        finally {
            report.timeline.ended_at = new Date().toISOString();
            report.timeline.duration_ms = new Date(report.timeline.ended_at).getTime() - new Date(report.timeline.started_at).getTime();
            await Reporter.writeReport(manifest.app_slug, releaseId, report);
        }
        return report;
    }
}
