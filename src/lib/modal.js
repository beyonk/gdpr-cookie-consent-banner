function modal (node, close) {
  const root = node.getRootNode()
  const opener = root.activeElement

  function focusable () {
    return [ ...node.querySelectorAll('input:not(:disabled), button') ]
  }

  function keepFocusInside (event) {
    const elements = focusable()
    const first = elements[0]
    const last = elements[elements.length - 1]
    const { activeElement } = root

    if (event.shiftKey && (activeElement === first || activeElement === node)) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  function handleKeydown (event) {
    if (event.key === 'Escape') {
      close()
    } else if (event.key === 'Tab') {
      keepFocusInside(event)
    }
  }

  node.addEventListener('keydown', handleKeydown)
  node.focus()

  return {
    destroy () {
      node.removeEventListener('keydown', handleKeydown)
      opener?.focus()
    }
  }
}

export {
  modal
}
