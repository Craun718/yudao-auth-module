import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const distDirectory = fileURLToPath(new URL('../dist/', import.meta.url))
const declarationFiles = (await readdir(distDirectory)).filter((file) => file.endsWith('.d.ts'))

await Promise.all(
  declarationFiles.map(async (file) => {
    const source = await readFile(join(distDirectory, file), 'utf8')
    const cjsSource = source.replaceAll(/(from\s+['"]\.\/[^'"]+)\.js(['"])/g, '$1.cjs$2')
    await writeFile(join(distDirectory, file.replace(/\.d\.ts$/, '.d.cts')), cjsSource)
  })
)
