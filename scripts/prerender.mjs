import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { createServer } from "vite";

const projectRoot = process.cwd();
const outputDirectory = resolve(projectRoot, "dist");
const template = await readFile(resolve(outputDirectory, "index.html"), "utf8");
const builtAssets = await readdir(resolve(outputDirectory, "assets"));
const vite = await createServer({
  configFile: resolve(projectRoot, "vite.config.mjs"),
  server: { middlewareMode: true },
  appType: "custom"
});

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function updateMeta(html, attribute, key, value) {
  const selector = new RegExp(`<meta(?=[^>]*\\b${attribute}="${key}")[^>]*>`);
  return html.replace(selector, (tag) => tag.replace(/content="[^"]*"/, `content="${escapeAttribute(value)}"`));
}

function createDocument(markup, { language, title, description, socialTitle, socialDescription, url, imageAlt }) {
  const resolvedMarkup = markup.replace(/\/assets\/([^/"?#]+)\.(webp|svg)/g, (path, name, extension) => {
    const builtAsset = builtAssets.find((file) => file.startsWith(`${name}-`) && file.endsWith(`.${extension}`));
    return builtAsset ? `/assets/${builtAsset}` : path;
  });
  let html = template
    .replace('<html lang="id">', `<html lang="${language}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeAttribute(title)}</title>`)
    .replace('<div id="root"></div>', `<div id="root">${resolvedMarkup}</div>`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${url}">`);

  html = updateMeta(html, "name", "description", description);
  html = updateMeta(html, "property", "og:url", url);
  html = updateMeta(html, "property", "og:title", socialTitle);
  html = updateMeta(html, "property", "og:description", socialDescription);
  html = updateMeta(html, "property", "og:image:alt", imageAlt);
  html = updateMeta(html, "name", "twitter:title", socialTitle);
  html = updateMeta(html, "name", "twitter:description", socialDescription);
  return html;
}

try {
  const [{ default: HomePage }, { default: MenuPage }, { copy }] = await Promise.all([
    vite.ssrLoadModule("/src/HomePage.tsx"),
    vite.ssrLoadModule("/src/MenuPage.tsx"),
    vite.ssrLoadModule("/src/home-copy.ts")
  ]);

  const homeHtml = createDocument(renderToString(createElement(HomePage)), {
    language: "id",
    title: copy.id["page.title"],
    description: copy.id["page.description"],
    socialTitle: copy.id["og.title"],
    socialDescription: copy.id["og.description"],
    url: "https://pikapiko-cafe.my.id/",
    imageAlt: copy.id["og.imageAlt"]
  });
  const menuHtml = createDocument(renderToString(createElement(MenuPage)), {
    language: "id",
    title: "Menu Pika Piko Cafe",
    description: "Lihat menu kopi, makanan, mocktail, teh, dan minuman herbal Pika Piko Cafe di Cileunyi, Kabupaten Bandung.",
    socialTitle: "Our Menu | Coffee, Food & Drinks · Menu Pika Piko Cafe",
    socialDescription: "Explore our coffee, food, tea & drinks. Lihat menu Pika Piko Cafe di Cileunyi, Bandung.",
    url: "https://pikapiko-cafe.my.id/menu.html",
    imageAlt: "Menu digital Pika Piko Cafe dengan foto suasana bar kopi"
  });

  await writeFile(resolve(outputDirectory, "index.html"), homeHtml, "utf8");
  await writeFile(resolve(outputDirectory, "menu.html"), menuHtml, "utf8");
  const menuDirectory = resolve(outputDirectory, "menu");
  await mkdir(menuDirectory, { recursive: true });
  await writeFile(resolve(menuDirectory, "index.html"), menuHtml, "utf8");
  console.log("Prerendered homepage and digital menu for search and sharing previews.");
} finally {
  await vite.close();
}
