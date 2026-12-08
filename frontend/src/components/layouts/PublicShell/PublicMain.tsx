'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect, useRef } from 'react'

export const PublicMain = ({ children }: { children: React.ReactNode }) => {
    const ref = useRef<HTMLElement>(null)
    const path = usePathname()
    useLayoutEffect(() => {
        const main = ref.current
        if (!main || !main.animate || !window.matchMedia) return
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
        const running = new Set<Animation>()
        const enter = (node: Element, scroll = false, delay = 0) => {
            if (node.matches(':focus-within') || reduced.matches) return
            const animation = node.animate(
                [
                    { opacity: scroll ? 0 : 0.22, transform: scroll ? 'translateY(16px)' : 'translateY(8px)' },
                    { opacity: 1, transform: 'none' },
                ],
                { duration: scroll ? 610 : 430, delay, fill: 'backwards', easing: 'cubic-bezier(.22,.74,.22,1)' },
            )
            running.add(animation)
            animation.onfinish = animation.oncancel = () => running.delete(animation)
        }
        // 詳細の写真には一覧からの拡大演出があるため、文章だけをフェードする。
        enter(main.querySelector('[data-page-copy]') ?? main)
        let observer: IntersectionObserver | undefined
        let additions: MutationObserver | undefined
        if ('IntersectionObserver' in window) {
            const watched = new WeakSet<Element>()
            observer = new IntersectionObserver((entries) => {
                let order = 0
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue
                    observer?.unobserve(entry.target)
                    enter(entry.target, true, Math.min(order++, 3) * 65)
                }
            })
            const watch = (node: Element) => {
                if (watched.has(node)) return
                watched.add(node)
                if (node.getBoundingClientRect().top >= window.innerHeight) observer?.observe(node)
            }
            main.querySelectorAll('[data-reveal]').forEach(watch)
            // 「もっと見る」や絞り込みで追加された作品も一度だけ表示する。
            additions = new MutationObserver((records) => {
                for (const record of records)
                    record.addedNodes.forEach((node) => {
                        if (!(node instanceof Element)) return
                        if (node.matches('[data-reveal]')) watch(node)
                        node.querySelectorAll('[data-reveal]').forEach(watch)
                    })
            })
            additions.observe(main, { childList: true, subtree: true })
        }
        // 軽減中も通過済みの要素を記録し、解除後は未表示の要素だけを動かす。
        const cancelRunning = () => running.forEach((animation) => animation.cancel())
        const onMotionChange = () => {
            if (reduced.matches) cancelRunning()
        }
        reduced.addEventListener('change', onMotionChange)
        return () => {
            observer?.disconnect()
            additions?.disconnect()
            cancelRunning()
            reduced.removeEventListener('change', onMotionChange)
        }
    }, [path])
    return <main ref={ref}>{children}</main>
}
