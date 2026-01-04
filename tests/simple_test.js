import { Parser } from '../dist/src/modules/parser.js';
import * as fs from 'fs/promises';
import * as path from 'path';

async function runTest() {
  console.log('🧪 Running Simple Parser Tests...');
  const testDir = path.join(process.cwd(), 'tests', 'test_repo_simple');
  await fs.mkdir(testDir, { recursive: true });
  const manifestPath = path.join(testDir, 'ikoma.release.json');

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

  await fs.rm(testDir, { recursive: true, force: true });
}

runTest().catch(console.error);
