export default function makeTableScrollable(table) {
  const container = document.createElement('div')
  table.before(container)
  container.append(table)

  const caption = table.caption?.textContent.trim()
  const label = caption ? `Scrollable table: ${caption}` : 'Scrollable table'
  const update = () => {
    const overflows = container.scrollWidth > container.clientWidth
    container.classList.toggle('scrollable-table', overflows)

    if (overflows) {
      container.tabIndex = 0
      container.setAttribute('role', 'region')
      container.setAttribute('aria-label', label)
    } else {
      container.removeAttribute('tabindex')
      container.removeAttribute('role')
      container.removeAttribute('aria-label')
    }
  }

  const resizeObserver = new ResizeObserver(update)
  resizeObserver.observe(container)
  resizeObserver.observe(table)
}
