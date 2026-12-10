<script setup lang="ts">
import type { DefaultTheme } from 'vitepress/theme'
import { computed } from 'vue'

import { useData } from '../composables/data'
import { useLayout } from '../composables/layout'
import {
  filterOverviewItems,
  getOverviewItems,
  resolveSidebarItems,
  type OverviewItemsInput
} from '../support/sidebar'
import VPLink from './VPLink.vue'

type SidebarItem = DefaultTheme.SidebarItem

const props = defineProps<{
  /**
   * Render these items instead of looking them up in the sidebar. Accepts an
   * array of items, a single group (its children are rendered) or a
   * multi-sidebar entry (`{ base, items }`).
   */
  items?: OverviewItemsInput
  /**
   * Base path prepended to the links of `items`, like the sidebar `base`.
   */
  base?: string
  /**
   * Use the sidebar item with this link as the root.
   */
  link?: string
  /**
   * Number of nested group levels rendered with sub-headings, counting the
   * root. Deeper groups show their children in the same grid. `1` renders a
   * flat grid without sub-headings.
   */
  depth?: number | string
  /**
   * Heading level used for the first level of group sub-headings.
   */
  level?: number | string
  /**
   * Links to leave out, as an array or a comma-separated string.
   */
  exclude?: string | string[]
}>()

interface Section {
  heading?: { text: string; link?: string; id: string; tag: string }
  cards: SidebarItem[]
}

const { page } = useData()
const { sidebar } = useLayout()

const exclude = computed(() =>
  Array.isArray(props.exclude)
    ? props.exclude
    : (props.exclude ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
)

const resolvedItems = computed(() => {
  if (props.items) {
    return filterOverviewItems(
      resolveSidebarItems(props.items, props.base),
      exclude.value
    )
  }
  return getOverviewItems(sidebar.value, page.value.relativePath, {
    link: props.link,
    exclude: exclude.value
  })
})

const sections = computed(() => {
  const depth = Math.max(1, Number(props.depth ?? 2) || 2)
  const level = Math.min(6, Math.max(2, Number(props.level ?? 2) || 2))
  const result: Section[] = [{ cards: [] }]
  const ids = new Map<string, number>()

  const uniqueId = (text: string) => {
    const base = slugify(text) || 'overview'
    const count = ids.get(base) ?? 0
    ids.set(base, count + 1)
    return count ? `${base}-${count}` : base
  }

  const addCard = (item: SidebarItem) => result[result.length - 1]!.cards.push(item)

  const walk = (items: SidebarItem[], depthLeft: number, headingLevel: number) => {
    for (const item of items) {
      if (!item.items?.length) {
        if (item.text && item.link) addCard(item)
        continue
      }
      // untitled groups render their children in place
      if (!item.text) {
        walk(item.items, depthLeft, headingLevel)
        continue
      }
      if (depthLeft > 1) {
        result.push({
          heading: {
            text: item.text,
            link: item.link,
            id: uniqueId(item.text),
            tag: `h${Math.min(6, headingLevel)}`
          },
          cards: []
        })
        walk(item.items, depthLeft - 1, headingLevel + 1)
        result.push({ cards: [] })
      } else {
        // past the depth limit, a group shows its children in place of itself
        walk(item.items, depthLeft, headingLevel)
      }
    }
  }

  walk(resolvedItems.value, depth, level)
  return result.filter((section) => section.heading || section.cards.length)
})

function slugify(text: string): string {
  return text
    .replace(/<[^>]*>/g, '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
}
</script>

<template>
  <div v-if="sections.length" class="VPOverview">
    <template v-for="section in sections" :key="section.heading?.id">
      <component
        :is="section.heading.tag"
        v-if="section.heading"
        :id="section.heading.id"
        tabindex="-1"
      >
        <span v-html="section.heading.text" />
        <a
          class="header-anchor"
          :href="`#${section.heading.id}`"
          :aria-label="`Permalink to “${section.heading.text.replace(/<[^>]*>/g, '')}”`"
        >&#8203;</a>
      </component>
      <div v-if="section.cards.length" class="grid">
        <VPLink
          v-for="item in section.cards"
          :key="item.link"
          class="card"
          :href="item.link"
          :target="item.target"
          :rel="item.rel"
          no-icon
        >
          <span class="title" v-html="item.text" />
          <span v-if="item.description" class="description" v-html="item.description" />
        </VPLink>
      </div>
    </template>
  </div>
</template>

<style scoped>
.VPOverview {
  margin: 16px 0;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
  margin: 16px 0;
}

.card {
  display: block;
  border: 1px solid var(--vp-c-divider);
  border-radius: 8px;
  padding: 11px 16px 13px;
  height: 100%;
  text-decoration: none;
  transition:
    border-color 0.25s,
    background-color 0.25s,
    box-shadow 0.25s;
}

.card:hover,
.card:focus-visible {
  border-color: var(--vp-c-brand-1);
  box-shadow: var(--vp-shadow-2);
}

.card:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 2px;
}

.title {
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 20px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
}

.title::after {
  content: '\2192';
  opacity: 0;
  transform: translateX(-4px);
  transition:
    opacity 0.25s,
    transform 0.25s;
}

.card:hover .title::after,
.card:focus-visible .title::after {
  opacity: 1;
  transform: translateX(0);
}

.description {
  display: block;
  margin-top: 2px;
  line-height: 20px;
  font-size: 12px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}
</style>
