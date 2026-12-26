/**
 * deps.mjs: the libraries the scripts load at run time, each installed once into a folder of
 * its own in the cache (one folder a library and version), so installs never remove each other
 * and a new pin is installed afresh. Nothing is added to the project.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

export const CACHE = process.env.BRAND_KIT_CACHE || join(homedir(), '.cache', 'brand-kit')

/**
 * A package by its pinned spec (`opentype.js@1.3.4`), loaded with require: one installed beside
 * the scripts if there is one, else the cached one, else installed into the cache with npm (no install scripts).
 * `entry` is the file to require when it isn't the package's main.
 */
export function need(spec, { entry, quiet = false } = {}) {
  const name = spec.replace(/(.)@[^@]*$/, '$1')
  try {
    return createRequire(import.meta.url)(entry || name)
  } catch {}
  const prefix = join(CACHE, 'npm', spec.replace(/[^a-z0-9.@-]+/gi, '_'))
  const req = createRequire(join(prefix, 'noop.js'))
  try {
    return req(entry || name)
  } catch {}
  mkdirSync(prefix, { recursive: true })
  if (!quiet) console.error(`logowright: installing ${spec} into ${prefix} (once)`)
  try {
    execFileSync('npm', ['install', '--no-save', '--no-audit', '--no-fund', '--ignore-scripts', '--prefix', prefix, spec], { stdio: ['ignore', 'ignore', 'pipe'] })
  } catch (e) {
    const said = String(e.stderr || e.message).trim().split('\n').filter(Boolean).slice(-3).join(' ')
    throw new Error(`logowright needs ${spec} and couldn't install it with npm (offline, or npm missing?). Run "npm install --prefix ${prefix} ${spec}" once with a connection. npm said: ${said}`)
  }
  return req(entry || name)
}
