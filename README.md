#!/usr/bin/env bash
# bootstrap_and_deploy.sh
# Usage: ./bootstrap_and_deploy.sh [GIT_URL]
# Default git url: https://github.com/Rohitpkkumar/Decentralized_Autonomous_University_on_ICP
#
# What it does (best-effort automated):
# 1. Clone the repo (or use existing dir)
# 2. Fix common shell-profile typo (Export -> export) in ~/.bash_profile (PROMPT before modifying)
# 3. Remove root workspace lockfile and node_modules that cause npm workspace issues
# 4. Ensure Rust WASM target exists
# 5. cargo update to refresh Cargo.lock (avoids --locked build errors)
# 6. Start dfx local replica
# 7. Detect frontend folder (tries ./frontend, ./src/frontend, ./src/BSB_project_frontend) and build it
# 8. Create frontend/.env.local template (user must fill canister IDs after first deploy)
# 9. Run `dfx deploy`
#
# NOTE: This script is intended for macOS/Linux dev machines. Read before running.

set -euo pipefail
IFS=$'\n\t'

GIT_URL="${1:-https://github.com/Rohitpkkumar/Decentralized_Autonomous_University_on_ICP}"
REPO_DIR="$(basename -s .git "$GIT_URL")"
ROOT="$(pwd)/$REPO_DIR"

echo "== DEU Bootstrap & Deploy =="
echo "Target repo: $GIT_URL"
echo "Target directory: $ROOT"
echo

# 0) Basic checks: dfx / rust / node / npm presence
command -v dfx >/dev/null 2>&1 || { echo "ERROR: dfx not found in PATH. Install dfx first: https://smartcontracts.org/docs/quickstart/"; exit 1; }
command -v rustc >/dev/null 2>&1 || { echo "ERROR: rustc not found. Install Rust (rustup)."; exit 1; }
command -v cargo >/dev/null 2>&1 || { echo "ERROR: cargo not found. Install Rust (rustup)."; exit 1; }

# Node/npm are required for frontend. We'll not force-install, only warn.
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "WARNING: node/npm not found. Frontend build will fail without node/npm."
  echo "Install Node (recommended Node 20+) and npm (>=9) or use nvm."
fi

# 1) Clone the repo if not present
if [ -d "$REPO_DIR" ]; then
  echo "Repository directory $REPO_DIR already exists. Skipping clone."
else
  echo "Cloning repository..."
  git clone "$GIT_URL"
fi

cd "$REPO_DIR"

# 2) Fix common .bash_profile typo (Export -> export)
BASH_PROFILE="$HOME/.bash_profile"
if [ -f "$BASH_PROFILE" ]; then
  if grep -q '^Export ' "$BASH_PROFILE"; then
    echo "Found 'Export' in $BASH_PROFILE on lines:"
    grep -n '^Export ' "$BASH_PROFILE" || true
    read -p "Would you like this script to replace 'Export' -> 'export' in $BASH_PROFILE? [y/N] " ans
    if [[ "${ans,,}" == "y" ]]; then
      # create backup
      cp "$BASH_PROFILE" "${BASH_PROFILE}.bak.$(date +%s)"
      sed -i '' -e 's/^Export /export /g' "$BASH_PROFILE" 2>/dev/null || sed -i -e 's/^Export /export /g' "$BASH_PROFILE"
      echo "Updated $BASH_PROFILE (backup saved). Please run: source ~/.bash_profile"
    else
      echo "Skipping automatic edit of $BASH_PROFILE. Broken 'Export' may cause dfx build-time bash -lc to fail."
    fi
  fi
fi

# 3) Clean up root-level npm workspace artifacts that cause dfx to run workspace prebuild
if [ -f package-lock.json ]; then
  echo "Removing root package-lock.json to avoid stale workspace config..."
  rm -f package-lock.json
fi
if [ -d node_modules ]; then
  echo "Removing root node_modules..."
  rm -rf node_modules
fi

# 4) Ensure wasm target for Rust
if ! rustup target list --installed | grep -q "wasm32-unknown-unknown"; then
  echo "Adding wasm32-unknown-unknown target..."
  rustup target add wasm32-unknown-unknown
else
  echo "Rust wasm target already installed."
fi

# 5) cargo update (refresh Cargo.lock so dfx's --locked builds succeed)
echo "Running cargo update to refresh top-level Cargo.lock (if workspace)."
if [ -f Cargo.toml ]; then
  cargo update || echo "cargo update failed; if offline, consider running without network or updating lock manually."
else
  echo "No top-level Cargo.toml found (unexpected)."
fi

# 6) Start dfx local replica (background)
echo
echo "Starting dfx local replica in background (if not already running)..."
if dfx status >/dev/null 2>&1; then
  echo "dfx is reachable; continuing."
else
  echo "Starting dfx..."
  dfx start --background
  sleep 2
fi

# 7) Choose frontend folder (order of preference)
CANDIDATES=( "frontend" "src/frontend" "src/BSB_project_frontend" )
FRONTEND_DIR=""
for d in "${CANDIDATES[@]}"; do
  if [ -d "$d" ]; then
    FRONTEND_DIR="$d"
    break
  fi
done

if [ -z "$FRONTEND_DIR" ]; then
  echo
  echo "WARNING: Could not find a frontend directory among: ${CANDIDATES[*]}"
  echo "Please create a frontend folder or update the script and dfx.json accordingly."
  read -p "Press Enter to continue and attempt dfx deploy without building frontend (NOT recommended) or Ctrl+C to abort..." _
else
  echo "Detected frontend directory: $FRONTEND_DIR"
fi

# 8) Install missing dev deps commonly required by Vite React projects (best-effort)
if [ -n "$FRONTEND_DIR" ]; then
  pushd "$FRONTEND_DIR" >/dev/null

  # Ensure package.json exists
  if [ ! -f package.json ]; then
    echo "ERROR: No package.json in $FRONTEND_DIR. Create one or point to the correct frontend folder."; popd >/dev/null; exit 1
  fi

  echo "Installing frontend dependencies with npm ci..."
  # prefer npm ci (clean install) if package-lock present, otherwise npm install
  if [ -f package-lock.json ]; then
    npm ci
  else
    npm install
  fi

  # Ensure @vitejs/plugin-react and vite-tsconfig-paths are present (they are needed by many configs)
  if ! npm ls @vitejs/plugin-react >/dev/null 2>&1; then
    echo "Installing @vitejs/plugin-react (dev dependency)..."
    npm install --save-dev @vitejs/plugin-react
  fi
  if ! npm ls vite-tsconfig-paths >/dev/null 2>&1; then
    echo "Installing vite-tsconfig-paths (dev dependency)..."
    npm install --save-dev vite-tsconfig-paths
  fi

  # Build frontend to ensure it is healthy BEFORE dfx tries to run it
  echo "Building frontend (local)..."
  if npm run build; then
    echo "Frontend build succeeded locally."
  else
    echo "Frontend build failed locally. Inspect output above and fix errors before retrying dfx deploy."
    popd >/dev/null
    exit 1
  fi

  popd >/dev/null
fi

# 9) Create a frontend .env.local template (if missing) with placeholder canister IDs
if [ -n "$FRONTEND_DIR" ]; then
  ENV_FILE="$FRONTEND_DIR/.env.local"
  if [ ! -f "$ENV_FILE" ]; then
    echo "Creating frontend .env.local template at $ENV_FILE"
    cat > "$ENV_FILE" <<EOF
VITE_IC_NETWORK=local
VITE_IC_HOST=http://127.0.0.1:4943
VITE_GOVERNANCE_BRIDGE_CANISTER_ID=<PUT_GOvernance_BRIDGE_CANISTER_ID_HERE>
VITE_COURSE_REGISTRY_CANISTER_ID=<PUT_COURSE_REGISTRY_CANISTER_ID_HERE>
VITE_ENROLLMENT_CANISTER_ID=<PUT_ENROLLMENT_CANISTER_ID_HERE>
VITE_CERTIFICATION_CANISTER_ID=<PUT_CERTIFICATION_CANISTER_ID_HERE>
EOF
    echo "Please update $ENV_FILE later with real canister IDs (dfx canister id <name>)."
  else
    echo "Found existing $ENV_FILE - leaving it intact."
  fi
fi

# 10) Final: dfx deploy
echo
echo "Running dfx deploy (this will build Rust canisters and upload frontend/dist assets)..."
dfx deploy

echo
echo "=== Deploy finished (dfx deploy returned). ==="
echo "Tip: If frontend needs canister IDs in .env.local, fetch them now and update:"
echo "  dfx canister id governance_bridge"
echo "  dfx canister id course_registry"
echo "  dfx canister id enrollment"
echo "  dfx canister id certification"
echo
echo "Then rebuild frontend (cd $FRONTEND_DIR && npm run build) and dfx deploy again if needed."
echo
echo "Done."
