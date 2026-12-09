'use client'

import { useId, useLayoutEffect, useRef, useState } from 'react'

import styles from './styles.module.scss'

// スマホは3行、PCは8行までの本文を表示する。
function previewFor(probe: HTMLParagraphElement, text: string, mobile: boolean) {
    const limit = parseFloat(getComputedStyle(probe).lineHeight) * (mobile ? 3 : 8) + 1
    probe.textContent = text
    if (probe.offsetHeight <= limit) return null
    const plain = mobile ? text.trim().replace(/\s+/gu, ' ') : text.trim()
    const chars =
        typeof Intl.Segmenter === 'function' ? Array.from(new Intl.Segmenter('ja').segment(plain), (part) => part.segment) : Array.from(plain)
    const excerpt = (n: number) =>
        chars
            .slice(0, n)
            .join('')
            .trimEnd()
            .replace(/[、。]+$/u, '') + '…'
    let lo = 0,
        hi = chars.length
    while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        probe.textContent = excerpt(mid)
        if (probe.offsetHeight <= limit) lo = mid
        else hi = mid - 1
    }
    return lo === chars.length ? plain : excerpt(lo)
}

export const ProductDescription = ({ text }: { text: string }) => {
    const id = useId()
    const copy = useRef<HTMLParagraphElement>(null)
    const probe = useRef<HTMLParagraphElement>(null)
    const [preview, setPreview] = useState<string | null>(null)
    const [expanded, setExpanded] = useState<boolean>(false)

    useLayoutEffect(() => {
        const box = copy.current
        const measure = probe.current
        if (!box || !measure || !window.matchMedia || typeof ResizeObserver === 'undefined') return
        const mobile = window.matchMedia('(max-width: 640px)')
        let lastWidth = 0
        const update = () => {
            const width = box.getBoundingClientRect().width
            if (width === lastWidth) return
            lastWidth = width
            setPreview(previewFor(measure, text, mobile.matches))
        }
        const remeasure = () => {
            lastWidth = 0
            update()
        }
        const observer = new ResizeObserver(update)
        observer.observe(box)
        mobile.addEventListener('change', remeasure)
        document.fonts?.addEventListener('loadingdone', remeasure)
        update()
        return () => {
            observer.disconnect()
            mobile.removeEventListener('change', remeasure)
            document.fonts?.removeEventListener('loadingdone', remeasure)
        }
    }, [text])
    const toggle = () => {
        if (expanded && copy.current && copy.current.getBoundingClientRect().top < 0) copy.current.scrollIntoView({ block: 'start' })
        setExpanded((value) => !value)
    }
    return (
        <section aria-labelledby={`${id}-heading`} className={styles['story']}>
            <h2 id={`${id}-heading`}>作品について</h2>
            <div className={styles['reader']}>
                <p className={styles['copy']} data-collapsed={Boolean(preview) && !expanded ? '' : undefined} id={id} ref={copy}>
                    {preview && !expanded ? preview : text}
                </p>
                {preview && (
                    <button aria-controls={id} aria-expanded={expanded} className={styles['read-more']} onClick={toggle} type="button">
                        {expanded ? '閉じる' : '続きを読む'}
                    </button>
                )}
                <div aria-hidden="true" className={styles['probe']} inert>
                    <p ref={probe} />
                </div>
            </div>
        </section>
    )
}
