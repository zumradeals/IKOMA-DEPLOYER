# IKOMA-DEPLOYER (V1)

Client de déploiement léger pour IKOMA MCP SERVER.

## Fonctionnalités
- **Preflight**: Validation locale du manifest `ikoma.release.json` et de la structure du dépôt.
- **Deploy**: Orchestration des outils MCP V1 pour cloner, configurer Supabase et déployer l'application.
- **Reporting**: Génération automatique de rapports de release en JSON et Markdown.

## Installation (CLI)

Pour installer la CLI `ikoma-deployer` globalement:

```bash
# 1. Installer les dépendances
npm install

# 2. Compiler le projet
npm run build

# 3. Lier le binaire globalement
sudo npm link

# 4. Vérifier l'installation
which ikoma-deployer
ikoma-deployer --help
```

## Utilisation

### Configuration
Le deployer utilise des variables d'environnement pour se connecter au serveur MCP :
- `MCP_TRANSPORT`: `stdio` (par défaut) ou `http`
- `MCP_CMD`: Commande pour lancer le serveur MCP (ex: `node /path/to/mcp/server.js`)
- `MCP_TOKEN`: Token d'authentification

### Commandes

Une fois installé, utilisez simplement `ikoma-deployer` :

1. **Preflight**
   ```bash
   ikoma-deployer preflight --git_url <url> --ref <ref>
   ```
2. **Deploy**
   ```bash
   ikoma-deployer deploy --git_url <url> --ref <ref>
   ```

## Structure du Manifest (`ikoma.release.json`)
```json
{
  "ikoma": { "contract_version": "1.0" },
  "app_slug": "my-app",
  "git_url": "...",
  "ref": "main",
  "type": "docker-compose",
  "service": "web",
  "port": 3000,
  "domain": "app.example.com",
  "healthcheck": "/health",
  "supabase": { "enabled": true, "functions": ["fn1"] },
  "env": { "required": ["DB_URL"] }
}
```
