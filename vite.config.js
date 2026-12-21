import { defineConfig } from 'vite'
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

// Only an explicit local build includes the user's reference scan.
const book = process.env.LANG_PDF
export default defineConfig({
  base: './',
  define: { __PRIVATE_BOOK__: JSON.stringify(Boolean(book)) },
  plugins: [
    {
      name: 'offline-assets',
      apply: 'build',
      writeBundle({ dir }) {
        if (book) copyFileSync(book, dir + '/reference.pdf')
        const files = readdirSync(dir, { recursive: true, withFileTypes: true })
          .filter((f) => f.isFile())
          .map((f) => f.parentPath.slice(dir.length + 1) + '/' + f.name)
          .map((name) => './' + name.replace(/^\//, ''))
          .sort()
        const hash = createHash('sha256')
        const template = readFileSync('src/sw.js', 'utf8')
        hash.update(template)
        for (const file of files) hash.update(file).update(readFileSync(dir + '/' + file))
        const version = hash.digest('hex').slice(0, 16)
        writeFileSync(
          dir + '/sw.js',
          'const version="' + version + '", files=' + JSON.stringify(files) + ';\n' + template,
        )
      },
    },
  ],
})
