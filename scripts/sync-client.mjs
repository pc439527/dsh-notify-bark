#!/usr/bin/env node
/**
 * Build the browser half (lib/client.js) directly from src/client/index.ts
 * using esbuild, wrapped in DSH's module-loader format
 * (`window.__ModuleLoader__.load`).
 *
 * Keeps `src/client/` as the single source of truth so Host and Client never
 * drift apart. Externalizes only the runtime modules provided by DSH's browser
 * module table (`react`, `react/jsx-runtime`, `@deepseek-ai/dsh-client-store`).
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'
import { build } from 'esbuild'

const rootDir = resolve(import.meta.dirname, '..')
const entryFile = resolve(rootDir, 'src/client/index.ts')
const outFile = resolve(rootDir, 'lib/client.js')
const PACKAGE_ID = 'dsh-notify-bark'
const CLASS_PREFIX = 'dshb_'

/**
 * Minimal CSS Modules plugin: scopes top-level `.className` selectors with
 * `dshb_`, minifies whitespace/comments, injects a single `<style>` tag into
 * `document.head` at runtime, and exports the class-name map.
 */
const cssModulesPlugin = {
  name: 'dsh-css-modules',
  setup(pluginBuild) {
    pluginBuild.onLoad({ filter: /\.module\.css$/ }, (args) => {
      const raw = readFileSync(args.path, 'utf8')
      const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, '')
      const classMap = {}
      const scoped = stripped.replace(/\.([a-zA-Z_][a-zA-Z0-9_-]*)/g, (_match, name) => {
        const mapped = `${CLASS_PREFIX}${name}`
        classMap[name] = mapped
        return `.${mapped}`
      })
      const minified = scoped
        .replace(/\s+/g, ' ')
        .replace(/\s*([{}:;,>+~])\s*/g, '$1')
        .replace(/;}/g, '}')
        .trim()
      const tagId = `${PACKAGE_ID}/${basename(args.path)}`
      const contents = [
        `const css = ${JSON.stringify(minified)};`,
        `const tagId = ${JSON.stringify(tagId)};`,
        `if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {`,
        `  const tag = document.createElement("style");`,
        `  tag.dataset.plugin = ${JSON.stringify(PACKAGE_ID)};`,
        `  tag.dataset.pluginCss = tagId;`,
        `  tag.textContent = css;`,
        `  document.head.appendChild(tag);`,
        `}`,
        ...Object.entries(classMap).map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`),
        `export default ${JSON.stringify(classMap)};`,
      ].join('\n')
      return { contents, loader: 'js' }
    })
  },
}

const result = await build({
  entryPoints: [entryFile],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-store'],
  plugins: [cssModulesPlugin],
  logLevel: 'silent',
})

if (result.outputFiles.length !== 1) {
  console.error(`sync-client: expected 1 output file, got ${result.outputFiles.length}`)
  process.exit(1)
}

const cjsBody = result.outputFiles[0].text
const wrapped = [
  '// dsh-notify-bark — browser half (auto-generated from src/client/index.ts via scripts/sync-client.mjs).',
  '// Do not edit lib/client.js by hand; run `pnpm run build` to regenerate.',
  `window.__ModuleLoader__.load({`,
  `  id: ${JSON.stringify(PACKAGE_ID)},`,
  `  factory: (require) => {`,
  `    var module = { exports: {} };`,
  `    var exports = module.exports;`,
  `    Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });`,
  cjsBody,
  `    return module.exports;`,
  `  },`,
  `});`,
  '',
].join('\n')

writeFileSync(outFile, wrapped, 'utf8')
console.log(`sync-client: built lib/client.js (${wrapped.length} bytes)`)
