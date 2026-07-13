# Containerization Notes
## Tic-Tac-Toe — Build, Push, and Deploy Sequence

---

## Assumptions

| # | Assumption |
|---|---|
| 1 | **Cloud provider: Microsoft Azure.** AKS is the managed Kubernetes cluster; Azure Container Registry (ACR) stores Docker images; Azure Database for PostgreSQL Flexible Server is the optional migration target for multi-replica scale. |
| 2 | **SQLite is used for the MVP.** A single backend replica + ReadWriteOnce PVC stores the database file. This limits the backend to **one running pod** (see scaling notes). |
| 3 | **NGINX Ingress Controller** is assumed for the cluster. It provides cookie-based session affinity required by Socket.IO. If AKS's native Application Gateway Ingress Controller (AGIC) is used instead, replace `nginx.ingress.kubernetes.io` annotations with `appgw.ingress.k8s.io` equivalents. |
| 4 | **cert-manager** is installed in the cluster to automate TLS certificates (Let's Encrypt). |
| 5 | **Terraform ≥ 1.5** and **Azure CLI (`az`)** are installed on the machine running the infra provisioning step. |
| 6 | **Docker ≥ 24** is available for building images. |
| 7 | `VITE_API_URL` and `VITE_SOCKET_URL` are **baked into the web image at build time** by Vite. This means a separate image is needed per environment (production vs staging). This is standard practice for Vite-bundled SPAs. |

---

## File Map

```
.
├── BACKEND/
│   └── Dockerfile                  ← Multi-stage Node.js backend image
├── web/
│   ├── Dockerfile                  ← Multi-stage Vite build → Nginx image
│   └── nginx.conf                  ← Nginx config: SPA routing + WebSocket headers
├── docker-compose.yml              ← Local multi-container stack
├── k8s/
│   ├── configmap-secret.yaml       ← Namespace + ConfigMap + Secret schema
│   ├── sqlite-pvc.yaml             ← PersistentVolumeClaim for SQLite file (managed-csi)
│   ├── backend-deployment.yaml     ← Backend Deployment (replicas: 1 for SQLite)
│   ├── backend-service.yaml        ← ClusterIP Service for backend
│   ├── web-deployment.yaml         ← Web Deployment (replicas: 2, stateless)
│   ├── web-service.yaml            ← ClusterIP Service for web
│   └── ingress.yaml                ← NGINX Ingress: routing + TLS + sticky sessions
└── terraform/
    ├── main.tf                     ← Resource Group, VNet, AKS cluster, ACR, Azure DB
    ├── variables.tf                ← All configurable inputs
    └── outputs.tf                  ← Registry URL, cluster name, kubeconfig command
```

---

## Step 0 — Local testing with Docker Compose

Before touching the cloud, validate both images build and start correctly:

```bash
# From the repo root
docker compose up --build

# Web:     http://localhost:3000
# Backend: http://localhost:4000
# SQLite:  persisted in Docker volume  sqlite_data

# To stop and remove containers (data volume survives):
docker compose down

# To also wipe the SQLite volume (full reset):
docker compose down -v
```

Override the JWT secret securely:
```bash
JWT_SECRET="$(openssl rand -hex 64)" docker compose up --build
```

---

## Step 1 — Terraform: provision Azure infrastructure

### 1.1 Authenticate
```bash
az login
az account set --subscription YOUR_SUBSCRIPTION_ID
```

### 1.2 Register required Azure resource providers (one-time)
```bash
az provider register --namespace Microsoft.ContainerService
az provider register --namespace Microsoft.ContainerRegistry
az provider register --namespace Microsoft.DBforPostgreSQL
az provider register --namespace Microsoft.Network
```

### 1.3 Initialise Terraform
```bash
cd terraform/
terraform init
```

### 1.4 Review the plan — confirm before applying
```bash
terraform plan \
  -var="subscription_id=YOUR_SUBSCRIPTION_ID" \
  -var="location=eastus" \
  -var="cluster_name=tictactoe-cluster" \
  -var="acr_name=tictactoeacr"
```

Expected plan summary (SQLite mode, no PostgreSQL):
```
Plan: 6 to add, 0 to change, 0 to destroy.
  + azurerm_resource_group.main
  + azurerm_virtual_network.main
  + azurerm_subnet.aks_nodes
  + azurerm_container_registry.acr
  + azurerm_kubernetes_cluster.main
  + azurerm_role_assignment.aks_acr_pull
  (Azure PostgreSQL skipped — db_sku is empty)
```

### 1.5 Apply
```bash
terraform apply \
  -var="subscription_id=YOUR_SUBSCRIPTION_ID" \
  -var="location=eastus" \
  -var="cluster_name=tictactoe-cluster" \
  -var="acr_name=tictactoeacr"
```

Type `yes` when prompted. Record the outputs — they are needed in step 2.

### 1.6 Configure kubectl
Use the `kubeconfig_command` from the Terraform output:
```bash
az aks get-credentials \
  --resource-group tictactoe-cluster-rg \
  --name tictactoe-cluster \
  --overwrite-existing
```

---

## Step 2 — Docker: build and push images

The `registry_url` output from Terraform is:
```
tictactoeacr.azurecr.io
```

### 2.1 Authenticate Docker with ACR
```bash
az acr login --name tictactoeacr
```

### 2.2 Build and push backend
```bash
REGISTRY="tictactoeacr.azurecr.io"
TAG=$(git rev-parse --short HEAD)    # e.g. a3f8c12 — immutable, traceable tag

docker build \
  --tag "${REGISTRY}/tictactoe-backend:${TAG}" \
  --tag "${REGISTRY}/tictactoe-backend:latest" \
  ./BACKEND/

docker push "${REGISTRY}/tictactoe-backend:${TAG}"
docker push "${REGISTRY}/tictactoe-backend:latest"
```

### 2.3 Build and push web frontend
```bash
docker build \
  --build-arg VITE_API_URL="https://tictactoe.example.com/api" \
  --build-arg VITE_SOCKET_URL="https://tictactoe.example.com" \
  --tag "${REGISTRY}/tictactoe-web:${TAG}" \
  --tag "${REGISTRY}/tictactoe-web:latest" \
  ./web/

docker push "${REGISTRY}/tictactoe-web:${TAG}"
docker push "${REGISTRY}/tictactoe-web:latest"
```

> **Note:** `VITE_API_URL` and `VITE_SOCKET_URL` are baked into the compiled
> JS bundle by Vite at build time. They cannot be overridden by runtime env vars.
> Build a new image for each environment (prod vs staging).

---

## Step 3 — Kubernetes: apply manifests

### 3.1 Inject the real JWT secret (before applying any manifests)
```bash
kubectl create namespace tictactoe --dry-run=client -o yaml | kubectl apply -f -

kubectl create secret generic tictactoe-secret \
  --from-literal=JWT_SECRET="$(openssl rand -hex 64)" \
  --namespace=tictactoe \
  --dry-run=client -o yaml | kubectl apply -f -
```

> Do NOT use the placeholder value in `k8s/configmap-secret.yaml` for production.
> The create-then-apply pattern above is idempotent and avoids committing secrets.

### 3.2 Update image tags in manifests
Replace the `REGISTRY_URL/...:TAG` placeholders in the two Deployment files:

```bash
REGISTRY="tictactoeacr.azurecr.io"
TAG=$(git rev-parse --short HEAD)

sed -i "s|REGISTRY_URL/tictactoe-backend:TAG|${REGISTRY}/tictactoe-backend:${TAG}|g" \
  k8s/backend-deployment.yaml

sed -i "s|REGISTRY_URL/tictactoe-web:TAG|${REGISTRY}/tictactoe-web:${TAG}|g" \
  k8s/web-deployment.yaml
```

### 3.3 Apply all manifests in dependency order
```bash
# 1. Namespace + ConfigMap + Secret schema (namespace must exist first)
kubectl apply -f k8s/configmap-secret.yaml

# 2. PVC (must exist before the backend Deployment mounts it)
kubectl apply -f k8s/sqlite-pvc.yaml

# 3. Services (must exist before Ingress references them)
kubectl apply -f k8s/backend-service.yaml
kubectl apply -f k8s/web-service.yaml

# 4. Deployments
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/web-deployment.yaml

# 5. Ingress (last — depends on Services)
kubectl apply -f k8s/ingress.yaml
```

Or apply everything at once (kubectl resolves order):
```bash
kubectl apply -f k8s/
```

### 3.4 Confirm rollout
```bash
kubectl rollout status deployment/tictactoe-backend -n tictactoe
kubectl rollout status deployment/tictactoe-web     -n tictactoe
kubectl get pods -n tictactoe
```

Expected output:
```
NAME                                  READY   STATUS    RESTARTS   AGE
tictactoe-backend-xxxxx               1/1     Running   0          90s
tictactoe-web-xxxxx                   1/1     Running   0          85s
tictactoe-web-yyyyy                   1/1     Running   0          85s
```

### 3.5 Get the Ingress IP / hostname
```bash
kubectl get ingress tictactoe-ingress -n tictactoe
```

```
NAME                 CLASS   HOSTS                    ADDRESS          PORTS     AGE
tictactoe-ingress    nginx   tictactoe.example.com    20.xxx.xxx.xxx   80, 443   2m
```

Point your DNS A record for `tictactoe.example.com` at that address.
cert-manager will issue a TLS certificate automatically.

---

## Step 4 — Verify ConfigMap and Secret

```bash
# Confirm ConfigMap keys
kubectl describe configmap tictactoe-config -n tictactoe

# Confirm secret exists (values are intentionally not shown)
kubectl get secret tictactoe-secret -n tictactoe
```

To verify the backend is reading the secret correctly:
```bash
kubectl exec -n tictactoe \
  $(kubectl get pod -n tictactoe -l component=backend -o jsonpath='{.items[0].metadata.name}') \
  -- printenv NODE_ENV PORT DB_PATH
```

---

## Socket.IO Sticky Sessions

### Why sticky sessions are required
Socket.IO starts with an HTTP upgrade handshake. The same pod that handles the
handshake must handle all subsequent frames for that connection. If a load balancer
routes a client's packets to a different pod, the socket is dropped.

### How they are implemented (this manifest set)
The Ingress uses the **NGINX Ingress Controller** with cookie-based session affinity:

```yaml
nginx.ingress.kubernetes.io/affinity: "cookie"
nginx.ingress.kubernetes.io/session-cookie-name: "TTTROUTE"
```

On first request to `/socket.io`, Nginx sets a `TTTROUTE` cookie in the response.
All subsequent requests from that browser carry the cookie, and Nginx uses it to
route to the same backend pod for the lifetime of the cookie (24 h by default).

### WebSocket upgrade headers
The Ingress also sets the required HTTP upgrade headers:
```yaml
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
```
Without these, the WebSocket handshake is refused by the proxy.

### Alternative: Socket.IO Redis Adapter
When the SQLite constraint is lifted (by migrating to Azure Database for PostgreSQL)
and `replicas > 1` is desired, install `@socket.io/redis-adapter` and an **Azure
Cache for Redis** instance. This allows any pod to handle any socket event without
affinity. Sticky sessions then become a performance optimisation rather than a hard
requirement.

### Testing affinity after a pod restart
```bash
# Kill the single backend pod
kubectl delete pod -n tictactoe \
  $(kubectl get pod -n tictactoe -l component=backend -o jsonpath='{.items[0].metadata.name}')

# Kubernetes recreates it (Recreate strategy — brief downtime ~5-10 s)
kubectl get pods -n tictactoe -w

# Open the app, start a game, and confirm Socket.IO reconnects automatically.
# The socket.io-client reconnection logic (reconnectionAttempts: 5, delay: 1500ms)
# handles the gap gracefully.
```

---

## SQLite PVC and Scaling Limits

| Constraint | Detail |
|---|---|
| `replicas: 1` (backend) | SQLite's WAL mode allows multiple readers but only one writer. Two backend pods on the same file would race on writes and corrupt the DB. The `Recreate` rollout strategy ensures zero overlap. |
| `ReadWriteOnce` PVC | AKS's `managed-csi` storage class is `ReadWriteOnce` (Azure Disk) — only one node can mount it at a time. This is a physical enforcement of the single-replica constraint. |
| Planned migration path | Set `db_sku = "B_Standard_B1ms"` in `terraform.tfvars` to provision Azure Database for PostgreSQL Flexible Server. Update the backend's DB driver from `better-sqlite3` to `pg`. Remove the PVC mount and switch to `DATABASE_URL`. Increase `replicas` to 2+ and change strategy from `Recreate` to `RollingUpdate`. |

---

## Scaling Limits Summary

| Component | Current limit | Remove limit by |
|---|---|---|
| Backend pods | 1 (SQLite) | Migrate to Azure DB for PostgreSQL; add Azure Cache for Redis adapter |
| Web pods | Unlimited | Already stateless; HPA can be added |
| DB connections | File-local | Azure DB for PostgreSQL with connection pooling (PgBouncer) |
| Socket routing | Cookie affinity (single pod) | Redis adapter makes all pods equal |

---

## Environment Variable Reference

| Variable | Source | Description |
|---|---|---|
| `NODE_ENV` | ConfigMap | Must be `production` |
| `PORT` | ConfigMap | Backend listen port (`4000`) |
| `DB_PATH` | ConfigMap | Path to SQLite file on the PVC volume |
| `JWT_SECRET` | Secret | HS256 signing key — generate with `openssl rand -hex 64` |
| `CORS_ORIGIN` | ConfigMap | Allowed web origin for CORS headers |
| `VITE_API_URL` | Docker build-arg | Baked into the web bundle at build time |
| `VITE_SOCKET_URL` | Docker build-arg | Baked into the web bundle at build time |
