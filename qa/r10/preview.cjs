// Isolated component checks only. No authenticated session, no server data.
const { chromium } = require("/app/browser/node_modules/playwright-core");
const fs = require("fs");
const esbuild = require("/node_modules/esbuild");
(async () => {
  const bundle = await esbuild.build({
    stdin: {
      contents: `import {createRoot} from 'react-dom/client';import {AdminShell} from '@/components/admin/AdminShell';import {LoginPageClient} from '@/components/admin/LoginPageClient';createRoot(document.querySelector('#app')).render(<AdminShell><LoginPageClient/></AdminShell>)`,
      resolveDir: process.cwd(),
      loader: "tsx",
    },
    plugins: [
      {
        name: "isolated",
        setup(b) {
          b.onResolve({ filter: /^next\// }, (a) => ({
            path: a.path,
            namespace: "shim",
          }));
          b.onLoad({ filter: /.*/, namespace: "shim" }, () => ({
            contents:
              'export const useRouter=()=>({}),usePathname=()=>location.pathname;export default "a";',
          }));
          b.onResolve({ filter: /^react(-dom)?(\/|$)/ }, (a) => ({
            path: require.resolve(a.path, { paths: ["/"] }),
          }));
        },
      },
    ],
    alias: { "@": process.cwd() + "/src" },
    bundle: true,
    outfile: "/tmp/demo.js",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    write: false,
  });
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  try {
    const p = await browser.newPage();
    await p.route("http://preview.local/**", (r) =>
      r.fulfill({
        contentType: "text/html",
        body:
          '<meta charset="utf-8"><style>body{margin:0}' +
          ["Inter", "Vazir"]
            .map(
              (f, i) =>
                `@font-face{font-family:${f};font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync("public/fonts/" + (i ? "vazirmatn-arabic" : "inter-latin") + "-wght-normal.woff2").toString("base64")})}`,
            )
            .join("") +
          bundle.outputFiles.find((f) => f.path.endsWith(".css")).text +
          '</style><div id="app"></div>',
      }),
    );
    p.setDefaultTimeout(3000);
    for (const [width, height] of [
      [360, 800],
      [390, 844],
      [768, 1024],
      [1366, 768],
      [1440, 900],
      [1920, 1080],
    ])
      for (const lang of ["fa", "en"])
        for (const mode of ["light", "dark"]) {
          await p.setViewportSize({ width, height });
          await p.emulateMedia({ colorScheme: mode });
          await p.goto("http://preview.local/" + lang + "/admin/login");
          await p.addScriptTag({
            content: bundle.outputFiles.find((f) => f.path.endsWith(".js"))
              .text,
          });
          await p.waitForSelector(
            `[data-dark="${mode === "dark"}"][dir=${lang === "fa" ? "rtl" : "ltr"}]`,
          );
          await p.evaluate(() => document.fonts.ready);
          const btn = p.locator("form button[type=button]");
          await btn.click();
          if (
            (await p.locator("#admin-password").getAttribute("type")) !== "text"
          )
            throw Error("toggle");
          await btn.click();
          await p.locator("button[type=submit]").click();
          if (!(await p.locator("#admin-user:focus").count()))
            throw Error("validation");
          if (
            await p.evaluate(
              () =>
                document.documentElement.scrollWidth > innerWidth ||
                document.querySelectorAll("input:not([id])").length,
            )
          )
            throw Error("overflow");
          await p.screenshot({
            path: `qa/r10/login-${lang}-${width}-${mode}.png`,
          });
          console.log(lang, width, mode, "OK");
        }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
