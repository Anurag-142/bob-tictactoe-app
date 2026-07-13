# ─────────────────────────────────────────────────────────────────────────────
# Tic-Tac-Toe — Azure Kubernetes Service infrastructure
#
# Assumption: Microsoft Azure is the target cloud provider.
# Rationale: AKS is the managed Kubernetes service; Azure Container Registry
# (ACR) stores Docker images; Azure Database for PostgreSQL Flexible Server
# provides the migration path from SQLite when horizontal backend scaling
# is needed.
#
# Alternatives:
#   GCP → GKE + Artifact Registry + Cloud SQL  (swap provider to hashicorp/google)
#   AWS → EKS + ECR + RDS PostgreSQL           (swap provider to hashicorp/aws)
#
# Prerequisites (one-time, manual):
#   az login
#   az account set --subscription YOUR_SUBSCRIPTION_ID
#   az provider register --namespace Microsoft.ContainerService
#   az provider register --namespace Microsoft.ContainerRegistry
#   az provider register --namespace Microsoft.DBforPostgreSQL
#   az provider register --namespace Microsoft.Network
# ─────────────────────────────────────────────────────────────────────────────

terraform {
  required_version = ">= 1.5.0"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 3.100"
    }
    azuread = {
      source  = "hashicorp/azuread"
      version = "~> 2.47"
    }
  }

  # Recommended: store state in Azure Blob Storage so the team shares state.
  # Uncomment and replace placeholders before running `terraform init`.
  # backend "azurerm" {
  #   resource_group_name  = "tictactoe-tfstate-rg"
  #   storage_account_name = "tictactoetfstate"
  #   container_name       = "tfstate"
  #   key                  = "tictactoe.terraform.tfstate"
  # }
}

provider "azurerm" {
  features {
    resource_group {
      prevent_deletion_if_contains_resources = false
    }
    key_vault {
      purge_soft_delete_on_destroy    = true
      recover_soft_deleted_key_vaults = true
    }
  }
  subscription_id = var.subscription_id
}

# ─────────────────────────────────────────────────────────────────────────────
# Resource Group
# ─────────────────────────────────────────────────────────────────────────────
resource "azurerm_resource_group" "main" {
  name     = "${var.cluster_name}-rg"
  location = var.location

  tags = {
    environment = var.environment
    app         = "tictactoe"
  }
}

# ─────────────────────────────────────────────────────────────────────────────
# Virtual Network
# ─────────────────────────────────────────────────────────────────────────────
resource "azurerm_virtual_network" "main" {
  name                = "${var.cluster_name}-vnet"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  address_space       = ["10.0.0.0/8"]

  tags = azurerm_resource_group.main.tags
}

resource "azurerm_subnet" "aks_nodes" {
  name                 = "${var.cluster_name}-nodes-subnet"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = ["10.1.0.0/16"]
}

resource "azurerm_subnet" "aks_pods" {
  name                 = "${var.cluster_name}-pods-subnet"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = ["10.2.0.0/16"]
}

# ─────────────────────────────────────────────────────────────────────────────
# Azure Container Registry (ACR)
# ─────────────────────────────────────────────────────────────────────────────
resource "azurerm_container_registry" "acr" {
  name                = var.acr_name    # must be globally unique, alphanumeric only
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  sku                 = "Basic"         # upgrade to Standard/Premium for geo-replication
  admin_enabled       = false           # use managed identity instead of admin credentials

  tags = azurerm_resource_group.main.tags
}

# ─────────────────────────────────────────────────────────────────────────────
# AKS Cluster
# ─────────────────────────────────────────────────────────────────────────────
resource "azurerm_kubernetes_cluster" "main" {
  name                = var.cluster_name
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  dns_prefix          = var.cluster_name
  kubernetes_version  = var.kubernetes_version

  default_node_pool {
    name                 = "system"
    node_count           = var.node_count
    vm_size              = var.node_vm_size
    os_disk_size_gb      = 50
    vnet_subnet_id       = azurerm_subnet.aks_nodes.id
    auto_scaling_enabled = true
    min_count            = 1
    max_count            = 5

    upgrade_settings {
      max_surge = "10%"
    }
  }

  # System-assigned managed identity — AKS manages its own credentials
  identity {
    type = "SystemAssigned"
  }

  network_profile {
    network_plugin    = "azure"
    network_policy    = "azure"
    load_balancer_sku = "standard"
    service_cidr      = "10.3.0.0/16"
    dns_service_ip    = "10.3.0.10"
    pod_cidr          = "10.2.0.0/16"
  }

  tags = azurerm_resource_group.main.tags
}

# ─────────────────────────────────────────────────────────────────────────────
# Grant AKS pull access to ACR (acrpull role on the registry)
# ─────────────────────────────────────────────────────────────────────────────
resource "azurerm_role_assignment" "aks_acr_pull" {
  scope                = azurerm_container_registry.acr.id
  role_definition_name = "AcrPull"
  principal_id         = azurerm_kubernetes_cluster.main.kubelet_identity[0].object_id
}

# ─────────────────────────────────────────────────────────────────────────────
# Azure Database for PostgreSQL Flexible Server (optional, for multi-replica)
#
# Only created when var.db_sku is non-empty.
# To enable: set db_sku = "B_Standard_B1ms" in terraform.tfvars.
# When enabled, update the backend to use a DATABASE_URL env var instead of
# DB_PATH, and swap better-sqlite3 for pg / Knex / Prisma.
# ─────────────────────────────────────────────────────────────────────────────
resource "azurerm_postgresql_flexible_server" "postgres" {
  count               = var.db_sku != "" ? 1 : 0
  name                = "${var.cluster_name}-postgres"
  resource_group_name = azurerm_resource_group.main.name
  location            = azurerm_resource_group.main.location
  version             = "15"
  sku_name            = var.db_sku
  storage_mb          = 32768
  storage_tier        = "P4"

  administrator_login    = "pgadmin"
  administrator_password = var.db_admin_password

  backup_retention_days        = 7
  geo_redundant_backup_enabled = false

  tags = azurerm_resource_group.main.tags
}

resource "azurerm_postgresql_flexible_server_database" "app_db" {
  count     = var.db_sku != "" ? 1 : 0
  name      = var.db_name
  server_id = azurerm_postgresql_flexible_server.postgres[0].id
  collation = "en_US.utf8"
  charset   = "utf8"
}
