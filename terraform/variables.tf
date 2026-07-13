variable "subscription_id" {
  description = "Azure Subscription ID where all resources are created."
  type        = string
}

variable "location" {
  description = "Azure region for all resources (e.g. eastus, westeurope, uksouth)."
  type        = string
  default     = "eastus"
}

variable "cluster_name" {
  description = "Name of the AKS cluster and base name for related resources."
  type        = string
  default     = "tictactoe-cluster"
}

variable "kubernetes_version" {
  description = "Kubernetes version for the AKS cluster. Use 'az aks get-versions --location eastus' to list available versions."
  type        = string
  default     = "1.30"
}

variable "node_vm_size" {
  description = "Azure VM size for AKS worker nodes."
  type        = string
  default     = "Standard_D2s_v3"   # 2 vCPU, 8 GB RAM — sufficient for MVP
}

variable "node_count" {
  description = "Initial number of nodes in the default node pool (auto-scales 1–5)."
  type        = number
  default     = 2
}

variable "acr_name" {
  description = <<-EOT
    Name of the Azure Container Registry. Must be globally unique and contain
    only alphanumeric characters (no hyphens). Example: "tictactoeacr".
  EOT
  type        = string
  default     = "tictactoeacr"
}

variable "db_sku" {
  description = <<-EOT
    Azure Database for PostgreSQL Flexible Server SKU. Only used when SQLite
    is replaced for multi-replica scale. Set to empty string to skip
    PostgreSQL provisioning (SQLite MVP mode).
    Example: "B_Standard_B1ms"
  EOT
  type        = string
  default     = ""   # empty = SQLite-only MVP; set a SKU string to enable PostgreSQL
}

variable "db_name" {
  description = "Database name inside the PostgreSQL server (used when db_sku != '')."
  type        = string
  default     = "tictactoe"
}

variable "db_admin_password" {
  description = <<-EOT
    Administrator password for the PostgreSQL Flexible Server.
    Only required when db_sku is non-empty.
    Pass via TF_VAR_db_admin_password environment variable — never hardcode.
  EOT
  type        = string
  sensitive   = true
  default     = ""
}

variable "environment" {
  description = "Deployment environment tag (production, staging, etc.)."
  type        = string
  default     = "production"
}
