import { Command } from 'commander';
import { Parser } from './modules/parser.js';
import { Orchestrator } from './modules/orchestrator.js';
import * as fs from 'fs/promises';
import * as path from 'path';
import { execSync } from 'child_process';
const program = new Command();
program
    .name('ikoma-deployer')
    .description('CLI to deploy apps using IKOMA MCP SERVER')
    .version('1.0.0');
async function fetchRepo(gitUrl, ref) {
    const tempDir = path.join(process.cwd(), 'temp_clone_' + Math.random().toString(36).substring(7));
    execSync(`git clone --depth 1 --branch ${ref} ${gitUrl} ${tempDir}`, { stdio: 'ignore' });
    return tempDir;
}
program
    .command('preflight')
    .requiredOption('--git_url <url>', 'Git repository URL')
    .requiredOption('--ref <ref>', 'Git reference (branch/tag/commit)')
    .option('--manifest_path <path>', 'Path to manifest file', 'ikoma.release.json')
    .action(async (options) => {
    console.log('🚀 Starting preflight...');
    let repoPath = '';
    try {
        repoPath = await fetchRepo(options.git_url, options.ref);
        const manifestPath = path.join(repoPath, options.manifest_path);
        const result = await Parser.validateManifest(manifestPath, repoPath);
        if (result.valid) {
            console.log('✅ READY');
        }
        else {
            console.log('❌ NOT READY');
            result.errors.forEach(err => console.log(`  - ${err}`));
            process.exit(1);
        }
    }
    catch (e) {
        console.error(`❌ Error: ${e.message}`);
        process.exit(1);
    }
    finally {
        if (repoPath)
            await fs.rm(repoPath, { recursive: true, force: true });
    }
});
program
    .command('deploy')
    .requiredOption('--git_url <url>', 'Git repository URL')
    .requiredOption('--ref <ref>', 'Git reference (branch/tag/commit)')
    .option('--manifest_path <path>', 'Path to manifest file', 'ikoma.release.json')
    .action(async (options) => {
    console.log('🚀 Starting deployment...');
    let repoPath = '';
    try {
        repoPath = await fetchRepo(options.git_url, options.ref);
        const manifestPath = path.join(repoPath, options.manifest_path);
        const validation = await Parser.validateManifest(manifestPath, repoPath);
        if (!validation.valid || !validation.manifest) {
            console.log('❌ Preflight failed. Run preflight command for details.');
            process.exit(1);
        }
        const orchestrator = new Orchestrator({
            transport: process.env.MCP_TRANSPORT || 'stdio',
            cmd: process.env.MCP_CMD,
            url: process.env.MCP_HTTP_URL,
            token: process.env.MCP_TOKEN
        });
        const report = await orchestrator.deploy(validation.manifest);
        console.log(`🏁 Deployment finished with status: ${report.status}`);
        console.log(`📄 Report generated in ./reports/${report.app.app_slug}/${report.release_id}/`);
        if (report.status === 'FAILED')
            process.exit(1);
    }
    catch (e) {
        console.error(`❌ Error: ${e.message}`);
        process.exit(1);
    }
    finally {
        if (repoPath)
            await fs.rm(repoPath, { recursive: true, force: true });
    }
});
program.parse();
