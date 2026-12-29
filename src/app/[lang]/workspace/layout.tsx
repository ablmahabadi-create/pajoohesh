import type { ReactNode } from "react";
import "../../workspace.css";
import "../../system.css";

/**
 * R07 workspace segment layout: only imports the workspace stylesheet so the
 * researcher chrome (sidebar, topbar, dialogs, calendar) is styled on every
 * workspace page. It renders no extra DOM — pages keep their own PageShell.
 */
export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return children;
}
