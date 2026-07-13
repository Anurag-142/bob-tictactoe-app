# ─────────────────────────────────────────────────────────────────────────────
# Terraform outputs
# These values are consumed by the CI/CD pipeline (build → push → deploy steps
# documented in CONTAINERIZATION_NOTES.md).
# ─────────────────────────────────────────────────────────────────────────────

output "cluster_name" {
  description = "Name of the AKS cluster."
  value       = azurerm_kubernetes_cluster.main.name
}

output "cluster_endpoint" {
  description = "AKS API server FQDN."
  value       = azurerm_kubernetes_cluster.main.fqdn
  sensitive   = true
}

output "kubeconfig_command" {
  description = "az CLI command to configure kubectl for this cluster."
  value       = "az aks get-credentials --resource-group ${azurerm_resource_group.main.name} --name ${azurerm_kubernetes_cluster.main.name} --overwrite-existing"
}

output "resource_group" {
  description = "Azure Resource Group containing all provisioned resources."
  value       = azurerm_resource_group.main.name
}

output "registry_url" {
  description = "ACR login server URL — use as the image prefix in Kubernetes manifests."
  value       = azurerm_container_registry.acr.login_server
}

output "backend_image_name" {
  description = "Fully-qualified backend image name (tag not included)."
  value       = "${azurerm_container_registry.acr.login_server}/tictactoe-backend"
}

output "web_image_name" {
  description = "Fully-qualified web image name (tag not included)."
  value       = "${azurerm_container_registry.acr.login_server}/tictactoe-web"
}

output "vnet_id" {
  description = "Resource ID of the Virtual Network created for the cluster."
  value       = azurerm_virtual_network.main.id
}

output "postgres_fqdn" {
  description = "PostgreSQL Flexible Server FQDN (empty when SQLite mode is active)."
  value       = var.db_sku != "" ? azurerm_postgresql_flexible_server.postgres[0].fqdn : "N/A (SQLite mode)"
}
