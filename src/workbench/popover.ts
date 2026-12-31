// Popovers open declaratively; this only places them below their button.
export const placePopover = (event: Event): void => {
  if ((event as Event & { newState?: string }).newState !== 'open') return
  const popover = event.target as HTMLElement
  const anchor = document.querySelector(`[popovertarget="${popover.id}"]`)
  if (!anchor) return
  const box = anchor.getBoundingClientRect()
  popover.style.top = `${Math.max(8, Math.min(box.bottom + 4, window.innerHeight - popover.offsetHeight - 8))}px`
  popover.style.left = `${Math.max(8, Math.min(anchor.classList.contains('chip') ? box.left + (box.width - popover.offsetWidth) / 2 : box.right - popover.offsetWidth, window.innerWidth - popover.offsetWidth - 8))}px`
  const current = popover.querySelector<HTMLElement>('input:checked, [aria-current]')
  const first = current ?? popover.querySelector<HTMLElement>('button, a, input')
  first?.focus()
}
