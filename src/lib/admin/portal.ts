// Shared portal container for admin overlays (Dialog, Dropdown, Tooltip, ...).
// The container lives under body, carries data-gitira-admin so the admin theme
// tokens apply, and mirrors dir/lang/theme from the active admin shell.
const PORTAL_ID = "gitira-admin-portal";
const THEME_ATTRIBUTES = ["data-admin-theme", "dir", "lang"] as const;

let observer: MutationObserver | null = null;
let observedPortal: HTMLElement | null = null;

function syncAttributes(portal: HTMLElement) {
  if (typeof document === "undefined") return;
  const source =
    document.querySelector<HTMLElement>(
      `[data-gitira-admin][data-admin-theme]:not(#${PORTAL_ID})`,
    ) ??
    document.querySelector<HTMLElement>(`[data-admin-theme]:not(#${PORTAL_ID})`);
  if (!source) return;
  for (const attribute of THEME_ATTRIBUTES) {
    const value = source.getAttribute(attribute);
    if (value === null) {
      if (portal.hasAttribute(attribute)) portal.removeAttribute(attribute);
    } else if (portal.getAttribute(attribute) !== value) {
      portal.setAttribute(attribute, value);
    }
  }
}

/**
 * Returns the admin portal element (created on first client use), or the
 * explicit container when the consumer provides one.
 */
export function getAdminPortalContainer(
  explicit?: HTMLElement | null,
): HTMLElement | undefined {
  if (explicit) return explicit;
  if (typeof document === "undefined") return undefined;

  let portal = document.getElementById(PORTAL_ID);
  if (!portal) {
    portal = document.createElement("div");
    portal.id = PORTAL_ID;
    document.body.appendChild(portal);
  }
  if (!portal.hasAttribute("data-gitira-admin")) {
    portal.setAttribute("data-gitira-admin", "");
  }
  syncAttributes(portal);

  if (observedPortal !== portal) {
    observer?.disconnect();
    observedPortal = portal;
    if (typeof MutationObserver !== "undefined") {
      observer = new MutationObserver(() => syncAttributes(portal));
      observer.observe(document.body, {
        subtree: true,
        attributes: true,
        attributeFilter: [...THEME_ATTRIBUTES],
      });
    }
  }
  return portal;
}
