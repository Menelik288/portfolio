import { site } from '../../src/data/content.js'

/** Reads public repositories only: requests carry no token, so private code is out of reach. */
const OWNER = site.contact.github.split('/').pop()!
const cache = new Map<string, { at: number; value: unknown }>()

async function cached<T>(url: string, read: (r: Response) => Promise<T>): Promise<T> {
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < 3_600_000) return hit.value as T
  const res = await fetch(url, { headers: { 'User-Agent': 'portfolio-assistant' }, signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(res.status === 404 ? 'Not found (it may be private).' : `GitHub answered ${res.status}. Try again later.`)
  const value = await read(res)
  if (cache.size > 200) cache.clear()
  cache.set(url, { at: Date.now(), value })
  return value
}

type Repo = { name: string; description: string | null; language: string | null; fork: boolean; pushed_at: string; homepage: string | null; stargazers_count: number }

export async function listRepos() {
  const repos = await cached(`https://api.github.com/users/${OWNER}/repos?per_page=100&sort=pushed`, (r) => r.json() as Promise<Repo[]>)
  return repos
    .filter((r) => !r.fork)
    .map((r) => `${r.name} | ${r.language ?? '?'} | last push ${r.pushed_at.slice(0, 10)} | ${r.stargazers_count} stars | ${r.homepage || 'no live link'} | ${r.description ?? 'no description'}`)
    .join('\n')
}

const text = (repo: string, path: string) =>
  cached(`https://raw.githubusercontent.com/${OWNER}/${repo}/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`, (r) => r.text())

const SKIP = /(^|\/)(node_modules|dist|build|\.git)\/|\.(png|jpe?g|gif|webp|svg|ico|glb|ttf|woff2?|mp[34]|lock)$|package-lock\.json$/i

export async function readRepo(repo: string, path?: string) {
  if (!/^[\w.-]{1,100}$/.test(repo) || /^\.+$/.test(repo) || path?.split('/').includes('..')) throw new Error('Invalid repository or path.')
  if (path) {
    const file = await text(repo, path)
    return file.length > 24_000 ? `${file.slice(0, 24_000)}\n[file cut here: ${file.length} characters in total]` : file
  }
  const [readme, tree] = await Promise.all([
    text(repo, 'README.md').catch(() => null),
    cached(`https://api.github.com/repos/${OWNER}/${repo}/git/trees/HEAD?recursive=1`, (r) => r.json() as Promise<{ tree: { path: string; type: string }[] }>).catch(() => null),
  ])
  if (!tree && !readme) throw new Error('GitHub could not be reached, or this repository does not exist or is private.')
  if (!tree) return `README:\n${readme!.slice(0, 10_000)}\n\n(The file list could not be loaded.)`
  const files = tree.tree.filter((f) => f.type === 'blob' && !SKIP.test(f.path)).map((f) => f.path)
  return `README:\n${readme?.slice(0, 10_000) ?? '(none)'}\n\nFILES (${files.length}):\n${files.slice(0, 300).join('\n')}`
}
