<script setup lang="ts">
import { placePopover } from '../popover'

defineProps<{
  id: string
  label: string
  value: string
}>()

const close = (event: Event): void => {
  const popover = event.currentTarget as HTMLElement
  popover.hidePopover?.()
  document.querySelector<HTMLElement>(`[popovertarget="${popover.id}"]`)?.focus()
}

// Arrow keys on radios also fire clicks (detail 0); only a pointer, Enter or Space closes the list.
const onClick = (event: MouseEvent): void => {
  if (event.detail > 0 && (event.target as Element).closest('label, a')) close(event)
}

const onKeydown = (event: KeyboardEvent): void => {
  if (event.key !== 'Enter' && event.key !== ' ') return
  if (!(event.target instanceof HTMLInputElement)) return
  event.preventDefault()
  close(event)
}
</script>

<template>
  <li class="row">
    <span class="row__title">{{ label }}<small><slot name="sub" /></small></span>
    <button type="button" class="combo" :popovertarget="id" :aria-label="`${label}: ${value}`">{{ value }}<span class="sym sym--down" aria-hidden="true" /></button>
    <div :id="id" popover="auto" class="popover" @toggle="placePopover" @click="onClick" @keydown="onKeydown">
      <fieldset>
        <legend>{{ label }}</legend>
        <slot />
      </fieldset>
    </div>
  </li>
</template>
