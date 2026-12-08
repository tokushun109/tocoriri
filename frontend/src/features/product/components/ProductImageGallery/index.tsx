'use client'
import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'

import { IProduct } from '../../type'
import { revealPhoto } from '../photoTransition'
import styles from './styles.module.scss'
export const ProductImageGallery = ({ product }: { product: IProduct }) => {
    const photos = product.productImages || []
    const [index, setIndex] = useState<number>(0)
    const [broken, setBroken] = useState<string[]>([])
    const frame = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const id = requestAnimationFrame(() => {
            if (frame.current) revealPhoto(product.uuid, frame.current)
        })
        return () => cancelAnimationFrame(id)
    }, [product.uuid])
    const start = useRef<number | null>(null)
    const move = (step: number) => setIndex((i) => (i + step + photos.length) % photos.length)
    const number = (n: number) => String(n).padStart(2, '0')
    const current = photos[index]
    const fail = (uuid: string) => setBroken((prev) => (prev.includes(uuid) ? prev : [...prev, uuid]))
    return (
        <div className={styles['album']}>
            <div
                className={styles['frame']}
                onPointerCancel={() => {
                    start.current = null
                }}
                onPointerDown={(event) => {
                    if (photos.length < 2 || !event.isPrimary || event.button !== 0) return
                    start.current = event.clientX
                    event.currentTarget.setPointerCapture(event.pointerId)
                }}
                onPointerUp={(event) => {
                    if (start.current === null || !event.isPrimary) return
                    const delta = event.clientX - start.current
                    start.current = null
                    if (Math.abs(delta) > 35) setIndex((i) => Math.max(0, Math.min(photos.length - 1, i - Math.sign(delta))))
                }}
                ref={frame}
            >
                {current?.apiPath && !broken.includes(current.uuid) ? (
                    <Image
                        alt={product.name}
                        draggable={false}
                        fill
                        key={current.uuid}
                        onError={() => fail(current.uuid)}
                        priority
                        sizes="(max-width:640px) 100vw, (max-width:1350px) 47vw, 630px"
                        src={current.apiPath}
                    />
                ) : (
                    <p>{current ? '写真を表示できません' : '写真を準備しています'}</p>
                )}
            </div>
            {photos.length > 1 && (
                <>
                    <div className={styles['navigator']}>
                        <button aria-label="前の写真" onClick={() => move(-1)} type="button" />
                        <div aria-atomic="true" aria-live="polite" className={styles['counter']} role="status">
                            <span>{number(index + 1)}</span>
                            <span className={styles['track']}>
                                {' '}
                                <span className={styles['separator']}> / </span>
                                <span style={{ width: ((index + 1) / photos.length) * 100 + '%' }} />
                            </span>
                            <span>{number(photos.length)}</span>
                        </div>
                        <button aria-label="次の写真" onClick={() => move(1)} type="button" />
                    </div>
                    <div
                        aria-label="作品の写真"
                        className={styles['options']}
                        onKeyDown={(event) => {
                            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
                            event.preventDefault()
                            const buttons = Array.from(event.currentTarget.querySelectorAll('button'))
                            const next =
                                (buttons.indexOf(event.target as HTMLButtonElement) + (event.key === 'ArrowLeft' ? -1 : 1) + photos.length) %
                                photos.length
                            setIndex(next)
                            buttons[next].focus()
                        }}
                        role="group"
                    >
                        {photos.map((photo, i) => (
                            <button
                                aria-label={`写真${i + 1}を表示`}
                                aria-pressed={i === index}
                                key={photo.uuid}
                                onClick={() => setIndex(i)}
                                type="button"
                            >
                                {photo.apiPath && !broken.includes(photo.uuid) ? (
                                    <Image alt={`${product.name} ${i + 1}`} fill onError={() => fail(photo.uuid)} sizes="60px" src={photo.apiPath} />
                                ) : (
                                    i + 1
                                )}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}
