import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function render(html, release) {
  if (release === null) {
    replace(/<span id="availability"[^>]*>.*?<\/span>/, '<span id="availability" role="status">正式版尚未发布</span>')
    replace(/<p id="download-note"[^>]*>.*?<\/p>/, '<p id="download-note" role="status">暂无可下载的安装包。</p>')
    replace(/<div class="assets">.*?<\/div>/s, '<div class="assets"></div>')
    return html
  }
  const { tag_name: tag, draft, prerelease, assets } = release
  if (draft !== false || prerelease !== false || !/^v\d+\.\d+\.\d+$/.test(tag)) {
    throw new Error('Expected a stable Ignis release')
  }

  const base = 'https://github.com/ignis-agents/ignis-agents.github.io/releases/download/' + tag + '/'
  const native = /^[\w.+-]+\.(dmg|pkg|exe|msi|msix|appimage|deb|rpm)$/i
  const portable = /^Ignis-(macOS|darwin|win|windows|linux)-(arm64|x64|x86_64|universal)\.(zip|tar\.(gz|xz))$/i
  const links = assets.flatMap(({ name, state, size, browser_download_url: url }) => {
    if (state !== 'uploaded' || !Number.isSafeInteger(size) || size <= 0 ||
        !(native.test(name) || portable.test(name)) || url !== base + name) return []
    return ['<a href="' + url + '"><span>' + name + '</span><strong>' + (size / 1048576).toFixed(1) + ' MB ↓</strong></a>']
  })
  if (!links.length) throw new Error('No valid installers. Keeping the previous page.')

  function replace(pattern, value) {
    if (!pattern.test(html)) throw new Error('Missing download markup: ' + pattern)
    html = html.replace(pattern, value)
  }
  replace(/<span id="availability"[^>]*>.*?<\/span>/, '<span id="availability" role="status">正式版 · ' + tag + '</span>')
  replace(/<p id="download-note"[^>]*>.*?<\/p>/, '<p id="download-note" role="status">' + tag + ' · 请按操作系统和处理器架构选择安装包。</p>')
  replace(/<div class="assets">.*?<\/div>/s, '<div class="assets">\n' + links.join('\n') + '\n</div>')
  return html
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const html = readFileSync('index.html', 'utf8')
  writeFileSync('index.html', render(html, JSON.parse(readFileSync(0, 'utf8'))))
}
