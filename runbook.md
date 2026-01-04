# Runbook de Déploiement IKOMA-DEPLOYER

Ce runbook décrit le processus de déploiement d'une application via le client **IKOMA-DEPLOYER** en utilisant le **IKOMA MCP SERVER**.

## 1. Prérequis

### 1.1. Configuration du Client IKOMA-DEPLOYER

Le client `ikoma-deployer` nécessite la configuration des variables d'environnement suivantes pour se connecter au serveur MCP :

| Variable d'Environnement | Valeur Exemple | Description |
| :--- | :--- | :--- |
| `MCP_TRANSPORT` | `stdio` | Le protocole de transport à utiliser (`stdio` ou `http`). |
| `MCP_CMD` | `node /path/to/mcp/server.js` | **Requis si `MCP_TRANSPORT=stdio`**. La commande complète pour lancer le serveur MCP. |
| `MCP_HTTP_URL` | `http://<host>:<port>` | **Requis si `MCP_TRANSPORT=http`**. L'URL de base du serveur HTTP MCP. |
| `MCP_TOKEN` | `<builder token>` | Le token d'authentification (rôle `builder` requis pour le déploiement). |

### 1.2. Manifeste de Release

Le dépôt de l'application doit contenir un fichier `ikoma.release.json` à la racine, conforme au schéma V1.

## 2. Processus de Déploiement

Le processus se déroule en deux étapes principales : `preflight` (vérification) et `deploy` (orchestration).

### 2.1. Étape 1 : Pré-vol (`preflight`)

Cette étape valide la configuration du manifest et la structure du dépôt **sans interagir avec le VPS**.

```bash
# Exemple d'exécution
node dist/src/index.js preflight --git_url https://github.com/zumradeals/demo-app.git --ref main
```

| Vérification | Description |
| :--- | :--- |
| **Manifest Schema** | Validation du format JSON et des types de champs. |
| **Contract Version** | Vérification que `ikoma.contract_version` est bien `1.0`. |
| **Supabase Folder** | Si `supabase.enabled=true`, vérification de la présence du dossier `supabase/` dans le dépôt. |

**Résultat Attendu** : `✅ READY` ou `❌ NOT READY` avec la liste des problèmes.

### 2.2. Étape 2 : Déploiement (`deploy`)

Cette étape orchestre les appels aux outils V1 du serveur MCP.

```bash
# Exemple d'exécution
node dist/src/index.js deploy --git_url https://github.com/zumradeals/demo-app.git --ref main
```

| Outil MCP V1 | Rôle | Description |
| :--- | :--- | :--- |
| `repo.clone` | Constructeur | Clone le dépôt dans le VPS avec un `release_id` unique. |
| `supabase.ensure` | Constructeur | Initialise l'environnement Supabase (si activé). |
| `supabase.apply` | Constructeur | Applique les migrations/fonctions Supabase (si activé). |
| `release.deploy` | Constructeur | Déploie l'application (Docker Compose/Dockerfile) et configure les variables d'environnement S1. |

**Comportement** : Le processus est *fail-fast* et s'arrête au premier outil MCP qui retourne `ok=false`.

## 3. Rapport de Release

Un rapport complet est généré après chaque tentative de déploiement (réussie ou échouée) dans le dossier `./reports/<app_slug>/<release_id>/`.

| Fichier | Format | Contenu |
| :--- | :--- | :--- |
| `release.report.json` | JSON | Source de vérité structurée, incluant la chronologie, les étapes MCP et les informations d'erreur. |
| `release.report.md` | Markdown | Résumé lisible par l'humain, idéal pour la communication. |

**Sécurité du Rapport** : Le token MCP et les valeurs des secrets sont systématiquement rédigés (`[REDACTED]`) dans le rapport. Seule la présence/absence des clés d'environnement requises est stockée.
