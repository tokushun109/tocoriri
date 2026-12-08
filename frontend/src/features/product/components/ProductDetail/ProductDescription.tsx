'use client'

import { useId, useLayoutEffect, useRef, useState } from 'react'

import styles from './styles.module.scss'

// 省略記号とボタンを含めた実際の行数で、3行に入る末尾を探す。
function previewFor(probe: HTMLParagraphElement, text: string) {
    const limit = parseFloat(getComputedStyle(probe).lineHeight) * 3 + 1
    const content = probe.querySelector('span')!
    const button = probe.querySelector('button')!
    content.textContent = text
    button.hidden = true
    if (probe.offsetHeight <= limit) return null
    button.hidden = false
    const plain = text.trim().replace(/\s+/gu, ' ')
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
    const copy = useRef<HTMLDivElement>(null)
    const probe = useRef<HTMLParagraphElement>(null)
    const [preview, setPreview] = useState<string | null>(null)
    const [expanded, setExpanded] = useState<boolean>(false)
    const [overflow, setOverflow] = useState<boolean>(false)
    const [fade, setFade] = useState<boolean>(false)

    useLayoutEffect(() => {
        const box = copy.current
        const measure = probe.current
        if (!box || !measure || !window.matchMedia || typeof ResizeObserver === 'undefined') return
        const mobile = window.matchMedia('(max-width: 640px)')
        let lastWidth = 0
        const update = () => {
            const scrollable = !mobile.matches && box.scrollHeight > box.clientHeight + 1
            setOverflow(scrollable)
            setFade(scrollable && box.scrollTop + box.clientHeight < box.scrollHeight - 1)
            if (!mobile.matches) {
                lastWidth = 0
                setPreview(null)
            } else if (box.clientWidth !== lastWidth) {
                lastWidth = box.clientWidth
                setPreview(previewFor(measure, text))
            }
        }
        const remeasure = () => {
            lastWidth = 0
            update()
        }
        const observer = new ResizeObserver(update)
        observer.observe(box)
        observer.observe(box.firstElementChild!)
        mobile.addEventListener('change', update)
        document.fonts?.addEventListener('loadingdone', remeasure)
        update()
        return () => {
            observer.disconnect()
            mobile.removeEventListener('change', update)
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
            <div className={styles['reader']} data-fade={fade || undefined}>
                <div
                    aria-label="作品について"
                    className={styles['copy']}
                    onScroll={({ currentTarget: box }) => setFade(overflow && box.scrollTop + box.clientHeight < box.scrollHeight - 1)}
                    ref={copy}
                    role="region"
                    tabIndex={overflow ? 0 : undefined}
                >
                    <p>
                        <span id={id}>{preview && !expanded ? preview : text}</span>
                        {preview && (
                            <button aria-controls={id} aria-expanded={expanded} onClick={toggle} type="button">
                                {expanded ? '閉じる' : '続きを読む'}
                            </button>
                        )}
                    </p>
                </div>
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
