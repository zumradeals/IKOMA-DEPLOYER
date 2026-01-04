import { Parser } from '../src/modules/parser.js';
import * as fs from 'fs/promises';
import * as path from 'path';
async function runTest() {
    console.log('🧪 Running Parser Tests...');
    const testDir = path.join(process.cwd(), 'tests', 'test_repo');
    await fs.mkdir(testDir, { recursive: true });
    const manifestPath = path.join(testDir, 'ikoma.release.json');
    // Test 1: Valid manifest
    const validManifest = {
        ikoma: { contract_version: "1.0" },
        app_slug: "test-app",
        git_url: "https://github.com/test/repo.git",
        ref: "main",
        type: "docker-compose",
        service: "web",
        port: 8080,
        domain: null,
        healthcheck: "/",
        supabase: { enabled: false },
        env: { required: [] }
    };
    await fs.writeFile(manifestPath, JSON.stringify(validManifest));
    const result1 = await Parser.validateManifest(manifestPath, testDir);
    console.log(`Test 1 (Valid): ${result1.valid ? '✅' : '❌'}`);
    // Test 2: Invalid version
    const invalidManifest = { ...validManifest, ikoma: { contract_version: "2.0" } };
    await fs.writeFile(manifestPath, JSON.stringify(invalidManifest));
    const result2 = await Parser.validateManifest(manifestPath, testDir);
    console.log(`Test 2 (Invalid Version): ${!result2.valid ? '✅' : '❌'}`);
    // Test 3: Missing Supabase folder
    const sbManifest = { ...validManifest, supabase: { enabled: true } };
    await fs.writeFile(manifestPath, JSON.stringify(sbManifest));
    const result3 = await Parser.validateManifest(manifestPath, testDir);
    console.log(`Test 3 (Missing Supabase Folder): ${!result3.valid ? '✅' : '❌'}`);
    await fs.rm(testDir, { recursive: true, force: true });
}
runTest().catch(console.error);
