import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { render } from './downloads.mjs'

const html = readFileSync('index.html', 'utf8')
const file = (name, size = 1048576) => ({
  name, size, state: 'uploaded',
  browser_download_url: 'https://github.com/ignis-agents/ignis-agents.github.io/releases/download/v1.2.3/' + name
})
const release = { tag_name: 'v1.2.3', draft: false, prerelease: false,
  assets: [file('Ignis-macOS-arm64.zip'), file('Ignis.exe'), file('SHA256SUMS.txt'), file('empty.dmg', 0)] }

test('static version and filtered downloads update together', () => {
  const page = render(html, release)
  assert.doesNotMatch(page, /api\.github\.com|SHA256SUMS|empty\.dmg/)
  assert.ok(page.includes('正式版 · v1.2.3'))
  assert.ok(page.includes('1.0 MB ↓'))
  assert.equal(page.match(/releases\/download\/v1\.2\.3\//g).length, 2)
  assert.equal(render(page, release), page)
})

test('invalid release cannot overwrite the working page', () => {
  for (const patch of [{ draft: true }, { prerelease: true }, { tag_name: '<script>' },
    { assets: [] }, { assets: [file('"><script>.exe')] },
    { assets: [{ ...file('Ignis.exe'), browser_download_url: 'https://example.org' }] }]) {
    assert.throws(() => render(html, { ...release, ...patch }))
  }
})

test('withdrawal clears stale download links', () => {
  const empty = render(render(html, release), null)
  assert.doesNotMatch(empty, /releases\/download\//)
  assert.ok(empty.includes('正式版尚未发布'))
  assert.equal(render(empty, release), render(html, release))
})
