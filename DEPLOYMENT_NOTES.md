# Deployment Notes
## Tic-Tac-Toe — Live Deployment Record

---

## Deployment Status

| Step | Status | Notes |
|---|---|---|
| Prerequisite files generated | ✅ Complete | All Dockerfiles, k8s/, terraform/ files written |
| Docker build — backend | ✅ Verified locally | `tictactoe-backend:verify` — 262 MB |
| Docker build — web | ✅ Verified locally | `tictactoe-web:verify` — 74.4 MB |
| terraform init / apply | ⏳ Pending | Requires Azure credentials + terraform CLI |
| docker push to registry | ⏳ Pending | Requires ACR URL from terraform output |
| kubectl apply -f k8s/ | ⏳ Pending | Requires cluster kubeconfig from terraform output |
| Smoke test | ⏳ Pending | Requires live Ingress URL |

### Blockers on this machine
| Blocker | Detail |
|---|---|
| `terraform` not installed | `CommandNotFoundException` on `terraform version` |
| `az` CLI not installed | `CommandNotFoundException` on `az login` |
| No kubectl cluster context | `current-context is not set` |
| No Azure subscription / credentials | No active az session |

---

## Local Docker Build Verification (completed)

Both images were built and confirmed on this machine.

### Backend image
```
REPOSITORY          TAG       SIZE      IMAGE ID
tictactoe-backend   verify    262 MB    bc77d4fe5aae
```

**Multi-stage build summary:**
- **Stage `deps`**: `node:22-alpine` + native build tools (python3, make, g++) → `npm ci --omit=dev` → builds `better-sqlite3` native binding → strips build tools.
- **Stage `production`**: fresh `node:22-alpine` → copies only `node_modules`, `server.js`, `src/`, `db/` → drops to non-root `appuser` → exposes port 4000.

### Web image
```
REPOSITORY      TAG       SIZE      IMAGE ID
tictactoe-web   verify    74.4 MB   d5a8565125b4
```

**Multi-stage build summary:**
- **Stage `build`**: `node:22-alpine` + full devDeps → `vite build` → 117 modules → `dist/index.html` (0.45 kB) + `dist/assets/index-*.js` (334 kB, 108 kB gzip) + Bootstrap CSS (231 kB, 31 kB gzip).
- **Stage `production`**: `nginx:1.27-alpine` → custom `nginx.conf` (SPA routing, gzip, security headers) → Vite `dist/` → exposes port 80.

---

## Terraform Apply (to be completed with live credentials)

### Expected plan output (SQLite MVP, no PostgreSQL)
```
Terraform will perform the following actions:

  # azurerm_resource_group.main will be created
  + resource "azurerm_resource_group" "main" {
      + name     = "tictactoe-cluster-rg"
      + location = "eastus"
      ...
    }

  # azurerm_virtual_network.main will be created
  + resource "azurerm_virtual_network" "main" {
      + name          = "tictactoe-cluster-vnet"
      + address_space = ["10.0.0.0/8"]
      ...
    }

  # azurerm_subnet.aks_nodes will be created
  + resource "azurerm_subnet" "aks_nodes" { ... }

  # azurerm_container_registry.acr will be created
  + resource "azurerm_container_registry" "acr" {
      + name = "tictactoeacr"
      + sku  = "Basic"
      ...
    }

  # azurerm_kubernetes_cluster.main will be created
  + resource "azurerm_kubernetes_cluster" "main" {
      + name               = "tictactoe-cluster"
      + kubernetes_version = "1.30"
      + vm_size            = "Standard_D2s_v3"
      ...
    }

  # azurerm_role_assignment.aks_acr_pull will be created
  + resource "azurerm_role_assignment" "aks_acr_pull" {
      + role_definition_name = "AcrPull"
      ...
    }

Plan: 6 to add, 0 to change, 0 to destroy.
```

### Expected apply outputs
```
Outputs:

cluster_name       = "tictactoe-cluster"
cluster_endpoint   = <sensitive>
kubeconfig_command = "az aks get-credentials --resource-group tictactoe-cluster-rg --name tictactoe-cluster --overwrite-existing"
resource_group     = "tictactoe-cluster-rg"
registry_url       = "tictactoeacr.azurecr.io"
backend_image_name = "tictactoeacr.azurecr.io/tictactoe-backend"
web_image_name     = "tictactoeacr.azurecr.io/tictactoe-web"
vnet_id            = "/subscriptions/.../resourceGroups/tictactoe-cluster-rg/providers/Microsoft.Network/virtualNetworks/tictactoe-cluster-vnet"
postgres_fqdn      = "N/A (SQLite mode)"
```

### To fill in after running terraform apply:
```
cluster_name       = [FILL IN]
registry_url       = [FILL IN]
kubeconfig_command = [FILL IN]
apply_duration     = [FILL IN — expected ~8–12 min for AKS cluster creation]
```

---

## Docker Push (to be completed after terraform apply)

```bash
REGISTRY="tictactoeacr.azurecr.io"   # from terraform output registry_url
TAG=$(git rev-parse --short HEAD)

# Authenticate with ACR
az acr login --name tictactoeacr

# Tag and push backend
docker tag tictactoe-backend:verify "${REGISTRY}/tictactoe-backend:${TAG}"
docker push "${REGISTRY}/tictactoe-backend:${TAG}"

# Tag and push web
docker tag tictactoe-web:verify "${REGISTRY}/tictactoe-web:${TAG}"
docker push "${REGISTRY}/tictactoe-web:${TAG}"
```

### To fill in after push:
```
backend_image_digest = [FILL IN — from push output sha256:...]
web_image_digest     = [FILL IN]
push_timestamp       = [FILL IN]
```

---

## Kubernetes Deployment (to be completed after push)

```bash
# Configure kubectl
az aks get-credentials \
  --resource-group tictactoe-cluster-rg \
  --name tictactoe-cluster \
  --overwrite-existing

# 1. Create real JWT secret (do not use the placeholder in configmap-secret.yaml)
kubectl create secret generic tictactoe-secret \
  --from-literal=JWT_SECRET="$(openssl rand -hex 64)" \
  --namespace=tictactoe \
  --dry-run=client -o yaml | kubectl apply -f -

# 2. Patch image tags
REGISTRY="tictactoeacr.azurecr.io"
TAG=$(git rev-parse --short HEAD)
sed -i "s|REGISTRY_URL/tictactoe-backend:TAG|${REGISTRY}/tictactoe-backend:${TAG}|g" k8s/backend-deployment.yaml
sed -i "s|REGISTRY_URL/tictactoe-web:TAG|${REGISTRY}/tictactoe-web:${TAG}|g"         k8s/web-deployment.yaml

# 3. Apply
kubectl apply -f k8s/
```

### Expected pod status after rollout
```
NAME                                  READY   STATUS    RESTARTS   AGE
tictactoe-backend-<hash>              1/1     Running   0          90s
tictactoe-web-<hash-a>                1/1     Running   0          85s
tictactoe-web-<hash-b>                1/1     Running   0          85s
```

### Expected Ingress output
```
NAME                 CLASS   HOSTS                    ADDRESS          PORTS     AGE
tictactoe-ingress    nginx   tictactoe.example.com    20.xxx.xxx.xxx   80, 443   2m
```

### To fill in after kubectl apply:
```
ingress_ip           = [FILL IN]
deployment_url       = https://[FILL IN]
backend_ready_time   = [FILL IN]
web_ready_time       = [FILL IN]
```

---

## ConfigMap and Secret Verification (to be completed after apply)

Commands to run:
```bash
# Confirm ConfigMap contents
kubectl describe configmap tictactoe-config -n tictactoe

# Confirm Secret exists (values not shown by design)
kubectl get secret tictactoe-secret -n tictactoe

# Confirm env vars are injected correctly in the backend pod
kubectl exec -n tictactoe \
  $(kubectl get pod -n tictactoe -l component=backend -o jsonpath='{.items[0].metadata.name}') \
  -- printenv NODE_ENV PORT DB_PATH
```

### Expected output:
```
NODE_ENV=production
PORT=4000
DB_PATH=/data/tictactoe.db
```

### JWT_SECRET verification (safe check — does not expose the value):
```bash
kubectl exec -n tictactoe \
  $(kubectl get pod -n tictactoe -l component=backend -o jsonpath='{.items[0].metadata.name}') \
  -- sh -c 'test -n "$JWT_SECRET" && echo "JWT_SECRET is set" || echo "MISSING"'
```

Expected: `JWT_SECRET is set`

### To fill in after verification:
```
configmap_verified  = [PASS / FAIL]
secret_verified     = [PASS / FAIL]
env_vars_correct    = [PASS / FAIL]
```

---

## Smoke Test (to be completed after deployment)

### Pre-requisites
- Live URL: `https://tictactoe.example.com` (replace with actual Ingress address)
- Two browser tabs open, logged in as two different test users
- Browser DevTools Network tab open to confirm WebSocket frames

---

### Test 1 — Login
| Step | Expected | Result |
|---|---|---|
| Navigate to `https://[DEPLOYMENT_URL]` | Redirects to `/login` | ⏳ |
| Register test account `player1` / password `test123` | Success, redirected to Login | ⏳ |
| Register test account `player2` / password `test123` | Success | ⏳ |
| Log in as `player1` | Dashboard loads, scores show 0/0/0 | ⏳ |
| Refresh the page | Session restored (JWT from localStorage) | ⏳ |

---

### Test 2 — Dynamic board (3 players → 4×4 board)
| Step | Expected | Result |
|---|---|---|
| Dashboard → "Start New Game" → enter `3` | POST `/api/games` returns gameId | ⏳ |
| Game screen loads | 4×4 board renders (3+1=4 board size) | ⏳ |
| Board cell count | 16 cells visible | ⏳ |
| Turn indicator | Shows "Your turn — tap a cell" (player1 is first) | ⏳ |

---

### Test 3 — Real-time turn sync across two browser tabs
| Step | Expected | Result |
|---|---|---|
| Tab 1: logged in as `player1`, on game screen | Socket connected, tab shows "Your turn" | ⏳ |
| Tab 2: log in as `player2`, navigate to same gameId | Socket connected, tab shows "Waiting for player1" | ⏳ |
| Tab 1: click cell (0,0) | Move emitted; board-update received by both tabs | ⏳ |
| Tab 2: board updates instantly | Cell (0,0) fills with player1 symbol; turn advances to player2 | ⏳ |
| Tab 2: click cell (1,1) | Move emitted; board-update received by both tabs | ⏳ |
| Tab 1: board updates instantly | Cell (1,1) fills with player2 symbol; turn advances to player1 | ⏳ |
| DevTools (Tab 1): WebSocket frames | `board-update` frames visible in real time | ⏳ |

---

### Test 4 — Win detection and score update
| Step | Expected | Result |
|---|---|---|
| Play 4×4 board to a win condition (N=3 in a row) | `game-over` event emitted to both sockets | ⏳ |
| Game-over modal appears in both tabs | Correct winner announced | ⏳ |
| Click "Return to Dashboard" | Redirects to dashboard | ⏳ |
| Winner's dashboard: Wins counter | Incremented by 1 | ⏳ |
| Loser's dashboard: Losses counter | Incremented by 1 | ⏳ |
| Dashboard score update | Live (no manual refresh needed) | ⏳ |

---

### Test 5 — Socket.IO reconnection after pod restart
| Step | Expected | Result |
|---|---|---|
| Start a game, both sockets connected | Both tabs show active game | ⏳ |
| Run `kubectl delete pod -n tictactoe -l component=backend` | Pod killed; K8s recreates it (~5–10 s) | ⏳ |
| Both browser tabs show reconnecting state | socket.io-client attempts reconnect (5 attempts, 1500 ms delay) | ⏳ |
| After pod restart: re-emit `join-game` | Both sockets rejoin game room | ⏳ |
| Make a move after reconnect | `board-update` received by both tabs | ⏳ |
| TTTROUTE cookie still routes to new pod | New pod handles the same session (stateless JWT + SQLite on PVC) | ⏳ |

**Note on cookie affinity after restart:** Because the `Recreate` strategy starts exactly one new pod, the `TTTROUTE` cookie will be rebound to the new pod on the next request. There is a ~5–10 second window where moves fail with a connection error — this is expected and handled by the client's reconnection logic.

---

### Test 6 — Draw detection
| Step | Expected | Result |
|---|---|---|
| Play 4×4 board to fill all 16 cells with no winner | `game-over { result: "draw" }` | ⏳ |
| Draw modal in both tabs | "It's a Draw!" message | ⏳ |
| Both players' Draws counter | Incremented by 1 | ⏳ |

---

## Smoke Test Summary

```
Test 1 — Login / session restore:    [PASS / FAIL / NOT RUN]
Test 2 — Dynamic board (4×4):        [PASS / FAIL / NOT RUN]
Test 3 — Real-time sync:             [PASS / FAIL / NOT RUN]
Test 4 — Win detection + scores:     [PASS / FAIL / NOT RUN]
Test 5 — Pod restart / reconnect:    [PASS / FAIL / NOT RUN]
Test 6 — Draw detection:             [PASS / FAIL / NOT RUN]
```

---

## Final Deployment Summary

```
deployment_url        = [FILL IN after DNS propagates]
ingress_ip            = [FILL IN]
backend_image_digest  = [FILL IN]
web_image_digest      = [FILL IN]
aks_cluster_name      = [FILL IN]
azure_region          = eastus
terraform_apply_date  = [FILL IN]
smoke_test_date       = [FILL IN]
smoke_test_result     = [PASS / FAIL / PARTIAL]
```

---

## Teardown (when no longer needed)

```bash
# Remove Kubernetes resources (keeps the cluster, destroys app workloads)
kubectl delete namespace tictactoe

# Destroy all Azure infrastructure (cluster, registry, VNet, resource group)
cd terraform/
terraform destroy \
  -var="subscription_id=YOUR_SUBSCRIPTION_ID" \
  -var="location=eastus" \
  -var="cluster_name=tictactoe-cluster" \
  -var="acr_name=tictactoeacr"
```

> ⚠️ `terraform destroy` permanently deletes the AKS cluster and any data in the
> SQLite PVC (Azure Disk). Back up the database volume before destroying if game
> data must be retained.

---

*Deployment Notes — pending live execution. All local build steps verified.*
