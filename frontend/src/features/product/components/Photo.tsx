'use client'

import Image, { type ImageProps } from 'next/image'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import styles from './Photo.module.scss'

type Props = ImageProps & {
    fallback: ReactNode
    loadingIndicator?: 'frame' | 'status'
}

const visiblePhotos = new Map<Element, (_visible: boolean) => void>()
let observer: IntersectionObserver | undefined

function observePhoto(photo: HTMLImageElement, onVisibility: (_visible: boolean) => void) {
    if (typeof IntersectionObserver === 'undefined') {
        onVisibility(true)
        return
    }
    observer ??= new IntersectionObserver((entries) => {
        for (const entry of entries) visiblePhotos.get(entry.target)?.(entry.isIntersecting)
    })
    visiblePhotos.set(photo, onVisibility)
    observer.observe(photo)
    return () => {
        observer?.unobserve(photo)
        visiblePhotos.delete(photo)
    }
}

const PhotoImage = ({ alt, fallback, loadingIndicator, onError, onLoad, ...props }: Props) => {
    const [state, setState] = useState<'pending' | 'loaded' | 'failed'>('pending')
    const [showLoading, setShowLoading] = useState<boolean>(false)
    const image = useRef<HTMLImageElement>(null)

    useEffect(() => {
        const photo = image.current
        if (!photo || !loadingIndicator || state !== 'pending') return

        let delay: number | undefined
        const stopObserving = observePhoto(photo, (visible) => {
            window.clearTimeout(delay)
            if (!visible) {
                setShowLoading(false)
                return
            }
            // キャッシュ済み・すぐに表示できる写真では、読み込み表示を点滅させない。
            delay = window.setTimeout(() => {
                if (!photo.complete || !photo.naturalWidth) setShowLoading(true)
            }, 160)
        })
        return () => {
            window.clearTimeout(delay)
            stopObserving?.()
        }
    }, [loadingIndicator, state])

    if (state === 'failed') return fallback
    const waiting = loadingIndicator && state === 'pending' && showLoading
    return (
        <>
            <Image
                {...props}
                alt={alt}
                onError={(event) => {
                    setState('failed')
                    onError?.(event)
                }}
                onLoad={
                    loadingIndicator
                        ? (event) => {
                              setState('loaded')
                              onLoad?.(event)
                          }
                        : onLoad
                }
                ref={image}
            />
            {waiting && <span aria-hidden="true" className={styles['loading']} data-photo-loading="" />}
            {loadingIndicator === 'status' && (
                <span className={styles['status']} role="status">
                    {waiting ? '写真を読み込み中' : ''}
                </span>
            )}
        </>
    )
}

export const Photo = ({ src, fallback, ...props }: Props) => {
    const source = typeof src === 'string' ? src.trim() : src
    if (!source) return fallback
    // URLや表示枠が変わるたび、読み込みと失敗を独立して扱う。
    const key = typeof source === 'string' ? source : 'default' in source ? source.default.src : source.src
    return <PhotoImage {...props} fallback={fallback} key={key} src={source} />
}
