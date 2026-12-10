<script setup lang="ts">
import VPLink from './VPLink.vue'

defineProps<{
  href: string
  title: string
  /**
   * Small text shown above the title, such as "Next page".
   */
  label?: string
  /**
   * Small text shown below the title.
   */
  description?: string
  target?: string
  rel?: string
}>()
</script>

<template>
  <VPLink class="VPLinkCard" :href :target :rel>
    <span v-if="label" class="label" v-html="label" />
    <span class="title"><bdi v-html="title" /></span>
    <span v-if="description" class="description" v-html="description" />
  </VPLink>
</template>

<style scoped>
.VPLinkCard {
  display: block;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  padding: 0.6875rem 1rem 0.8125rem;
  width: 100%;
  height: 100%;
  text-decoration: none;
  transition: border-color 0.25s;
}

.VPLinkCard:hover {
  border-color: var(--vp-c-brand-1);
}

.label,
.description {
  display: block;
  line-height: 1.6666667;
  font-size: 0.75rem;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.title {
  display: block;
  line-height: 1.4285714;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  transition: color 0.25s;
}
</style>
