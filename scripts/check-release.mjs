import { readFileSync } from 'node:fs'

const tag = process.argv[2] ?? process.env.GITHUB_REF_NAME ?? ''
const version = tag.slice(1)
const semver = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+[0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*)?$/

if (!semver.test(tag)) {
  console.error(`Invalid release tag: ${tag}. Expected v<semver>, for example v0.1.0 or v0.2.0-rc.1.`)
  process.exit(1)
}

for (const path of ['package.json', 'packages/core/package.json', 'packages/react/package.json', 'packages/vue/package.json']) {
  const manifest = JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'))
  if (manifest.version !== version) {
    console.error(`${path}: version ${manifest.version} does not match tag ${tag}.`)
    process.exit(1)
  }
}

console.log(`Release versions match ${tag}.`)
