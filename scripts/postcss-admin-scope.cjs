// Scopes Tailwind output for the admin design system under [data-gitira-admin].
// Only files under src/styles/admin/ are changed, so the public site CSS is untouched.
const SCOPE = "[data-gitira-admin]";

function isAdminStyleFile(from) {
  if (!from) return false;
  return from.replace(/\\/g, "/").includes("src/styles/admin/");
}

function splitSelectorList(selector) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let current = "";
  for (const char of selector) {
    if (quote) {
      current += char;
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'") {
      quote = char;
      current += char;
      continue;
    }
    if (char === "(" || char === "[") depth += 1;
    if (char === ")" || char === "]") depth = Math.max(0, depth - 1);
    if (char === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

function scopeSelectorList(selector) {
  return splitSelectorList(selector)
    .map((part) => {
      const value = part.trim();
      if (!value) return value;
      if (value.startsWith(SCOPE)) return value;
      if (value.startsWith("&")) return value;
      const rootReplaced = value.replace(/^:root\b/, SCOPE).replace(/^:host\b/, SCOPE);
      if (rootReplaced !== value) return rootReplaced;
      return `${SCOPE} ${value}`;
    })
    .join(", ");
}

function scopeContainer(container, insideRule) {
  container.each((node) => {
    if (node.type === "atrule") {
      if (
        node.name === "keyframes" ||
        node.name === "-webkit-keyframes" ||
        node.name === "property"
      ) {
        return;
      }
      if (node.nodes) scopeContainer(node, insideRule);
      return;
    }
    if (node.type === "rule") {
      if (insideRule) {
        scopeContainer(node, true);
        return;
      }
      node.selector = scopeSelectorList(node.selector);
      scopeContainer(node, true);
    }
  });
}

function adminScopePlugin() {
  return {
    postcssPlugin: "gitira-admin-scope",
    Once(root, { result }) {
      if (!isAdminStyleFile(result.opts.from)) return;
      scopeContainer(root, false);
    },
  };
}

adminScopePlugin.postcss = true;

module.exports = adminScopePlugin;
