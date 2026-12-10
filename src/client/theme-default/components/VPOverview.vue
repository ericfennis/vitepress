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
import VPLinkCard from './VPLinkCard.vue'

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
        <VPLinkCard
          v-for="item in section.cards"
          :key="item.link"
          :href="item.link!"
          :title="item.text!"
          :description="item.description"
          :target="item.target"
          :rel="item.rel"
        />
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
</style>
