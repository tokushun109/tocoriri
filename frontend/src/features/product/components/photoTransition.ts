let origin: { rect: DOMRect; time: number; uuid: string } | undefined
export function rememberPhoto(uuid: string, tile: HTMLElement) {
    origin = { uuid, rect: tile.getBoundingClientRect(), time: performance.now() }
}
export function revealPhoto(uuid: string, frame: HTMLElement) {
    const from = origin
    origin = undefined
    if (
        !from ||
        from.uuid !== uuid ||
        performance.now() - from.time > 1600 ||
        !frame.animate ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
        return
    const dest = frame.getBoundingClientRect()
    if (!dest.width || !dest.height) return
    const { left, top, width } = from.rect
    frame.animate([{ transform: `translate(${left - dest.left}px,${top - dest.top}px) scale(${width / dest.width})` }, { transform: 'none' }], {
        duration: 540,
        easing: 'cubic-bezier(.21,.8,.22,1)',
    })
}
