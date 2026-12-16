export const ADMIN_HOSTNAME = "admin.ticona.chickenkiller.com";
export const STORE_HOSTNAME = "tienda.ticona.chickenkiller.com";

function isProductionDomain() {
  return (
    window.location.hostname === ADMIN_HOSTNAME ||
    window.location.hostname === STORE_HOSTNAME
  );
}

export function getAdminUrl(path) {
  if (!isProductionDomain()) {
    return path;
  }

  return `https://${ADMIN_HOSTNAME}${path}`;
}

export function getStoreUrl(path) {
  if (!isProductionDomain()) {
    return path;
  }

  return `https://${STORE_HOSTNAME}${path}`;
}