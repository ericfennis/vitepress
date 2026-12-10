import type { DefaultTheme } from 'vitepress/theme'

import { isActive, isExternal } from '../../shared'
import { ensureStartingSlash } from './utils'

export interface SidebarLink {
  text: string
  link: string
  docFooterText?: string
  rel?: string
  target?: string
}

type SidebarItem = DefaultTheme.SidebarItem

/**
 * Get the `Sidebar` from sidebar option. This method will ensure to get correct
 * sidebar config from `MultiSideBarConfig` with various path combinations such
 * as matching `guide/` and `/guide/`. If no matching config was found, it will
 * return empty array.
 */
export function getSidebar(
  _sidebar: DefaultTheme.Sidebar | undefined,
  path: string
): SidebarItem[] {
  if (Array.isArray(_sidebar)) return addBase(_sidebar)
  if (_sidebar == null) return []

  path = ensureStartingSlash(path)

  const dir = Object.keys(_sidebar)
    .sort((a, b) => {
      return b.split('/').length - a.split('/').length
    })
    .find((dir) => {
      // make sure the multi sidebar key starts with slash too
      return path.startsWith(ensureStartingSlash(dir))
    })

  const sidebar = dir ? (_sidebar[dir] ?? []) : []
  return Array.isArray(sidebar)
    ? addBase(sidebar)
    : addBase(sidebar.items, sidebar.base)
}

/**
 * Get or generate sidebar group from the given sidebar items.
 */
export function getSidebarGroups(sidebar: SidebarItem[]): SidebarItem[] {
  const groups: SidebarItem[] = []

  let lastGroupIndex: number = 0

  for (const item of sidebar) {
    if (item.items) {
      lastGroupIndex = groups.push(item)
      continue
    }

    let group = groups[lastGroupIndex]

    if (!group) {
      group = { items: [] }
      groups.push(group)
    }

    group.items?.push(item)
  }

  return groups
}

export function getFlatSideBarLinks(sidebar: SidebarItem[]): SidebarLink[] {
  const links: SidebarLink[] = []

  function recursivelyExtractLinks(items: SidebarItem[]) {
    for (const item of items) {
      if (item.text && item.link) {
        links.push({
          text: item.text,
          link: item.link,
          docFooterText: item.docFooterText,
          rel: item.rel,
          target: item.target
        })
      }

      if (item.items) {
        recursivelyExtractLinks(item.items)
      }
    }
  }

  recursivelyExtractLinks(sidebar)

  return links
}

/**
 * Check if the given sidebar item contains any active link.
 */
export function hasActiveLink(
  path: string,
  hash: string,
  items: SidebarItem | SidebarItem[],
  skipHashCheck = false
): boolean {
  if (Array.isArray(items)) {
    return items.some((item) => hasActiveLink(path, hash, item, skipHashCheck))
  }
  if (items.link && isActive(path, hash, items.link, false, skipHashCheck)) {
    return true
  }
  if (items.items) {
    return hasActiveLink(path, hash, items.items, skipHashCheck)
  }
  return false
}

export interface OverviewOptions {
  /**
   * Use the sidebar item with this link as the root instead of the item that
   * matches the current page.
   */
  link?: string
  /**
   * Links to leave out of the overview.
   */
  exclude?: string[]
}

/**
 * Resolve the sidebar items an overview should render for the given page.
 *
 * - The sidebar item matching `options.link`, or else the current page, is
 *   looked up. If it has children, those are returned.
 * - Otherwise the whole sidebar is returned.
 *
 * The current page and any `options.exclude` links are always removed.
 */
export function getOverviewItems(
  sidebar: SidebarItem[],
  path: string,
  options: OverviewOptions = {}
): SidebarItem[] {
  const target = options.link ?? path
  const match = findSidebarItem(sidebar, target)
  const items = match?.items?.length ? match.items : sidebar
  return filterOverviewItems(items, [path, ...(options.exclude ?? [])])
}

/**
 * Remove items whose link matches one of `excluded`, and groups left empty.
 */
export function filterOverviewItems(
  items: SidebarItem[],
  excluded: string[]
): SidebarItem[] {
  const result: SidebarItem[] = []
  for (const item of items) {
    if (
      item.link &&
      !item.items?.length &&
      excluded.some((path) => matchesLink(path, item.link!))
    ) {
      continue
    }
    if (item.items) {
      const children = filterOverviewItems(item.items, excluded)
      if (!children.length && !item.link) continue
      result.push({ ...item, items: children })
    } else {
      result.push(item)
    }
  }
  return result
}

function findSidebarItem(
  items: SidebarItem[],
  path: string
): SidebarItem | undefined {
  for (const item of items) {
    if (item.link && matchesLink(path, item.link)) return item
    if (item.items) {
      const found = findSidebarItem(item.items, path)
      if (found) return found
    }
  }
}

function matchesLink(path: string, link: string): boolean {
  return isActive(path.replace(/^\/+/, ''), '', link, false, true)
}

export type OverviewItemsInput =
  SidebarItem[] | SidebarItem | { items: SidebarItem[]; base?: string }

/**
 * Normalize custom overview items and apply `base` to their links. Accepts an
 * array of items, a single group (its children are used) or a multi-sidebar
 * entry (`{ base, items }`), so any part of `theme.sidebar` can be passed.
 */
export function resolveSidebarItems(
  input: OverviewItemsInput,
  base?: string
): SidebarItem[] {
  if (Array.isArray(input)) return addBase(input, base)
  return addBase(input.items ?? [], input.base || base)
}

function addBase(items: SidebarItem[], _base?: string): SidebarItem[] {
  return [...items].map((_item) => {
    const item = { ..._item }
    const base = item.base || _base
    if (base && item.link && !isExternal(item.link))
      item.link = base + item.link.replace(/^\//, base.endsWith('/') ? '' : '/')
    if (item.items) item.items = addBase(item.items, base)
    return item
  })
}
