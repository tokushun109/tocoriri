'use client'

import { useId, useLayoutEffect, useRef, useState } from 'react'

import styles from './styles.module.scss'

// スマホでは文末のボタンも含め、PCでは本文だけの行数を測る。
function previewFor(probe: HTMLParagraphElement, text: string, mobile: boolean) {
    const limit = parseFloat(getComputedStyle(probe).lineHeight) * (mobile ? 3 : 8) + 1
    const content = probe.querySelector('span')!
    const button = probe.querySelector('button')!
    content.textContent = text
    button.hidden = true
    if (probe.offsetHeight <= limit) return null
    button.hidden = !mobile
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
        content.textContent = excerpt(mid)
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
        <section className={styles['story']}>
            <h2>作品について</h2>
            <div className={styles['reader']}>
                <p className={styles['copy']} data-collapsed={Boolean(preview) && !expanded ? '' : undefined} ref={copy}>
                    <span id={id}>{preview && !expanded ? preview : text}</span>
                    {preview && (
                        <button aria-controls={id} aria-expanded={expanded} onClick={toggle} type="button">
                            {expanded ? '閉じる' : '続きを読む'}
                        </button>
                    )}
                </p>
                <div aria-hidden="true" className={styles['probe']} inert>
                    <p ref={probe}>
                        <span />
                        <button type="button">続きを読む</button>
                    </p>
                </div>
            </div>
        </section>
    )
}
