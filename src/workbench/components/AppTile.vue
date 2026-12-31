<script setup lang="ts">
import { APP_ICONS } from '../app-icons'
import { tileStyle } from '../text'

defineProps<{ id: string, name: string, category: string }>()
const base = import.meta.env.BASE_URL
</script>

<template>
  <img v-if="APP_ICONS[id]" class="appicon" :src="`${base}app-icons/${id}.${APP_ICONS[id]}`" alt="" width="32" height="32" loading="lazy">
  <span v-else class="tile" :style="tileStyle(name)" aria-hidden="true"><span class="sym" :class="`sym--${category}`" /></span>
</template>
