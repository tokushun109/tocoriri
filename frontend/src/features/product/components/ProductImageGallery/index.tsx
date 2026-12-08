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
    const current = photos[index]
    const fail = (uuid: string) => setBroken((prev) => (prev.includes(uuid) ? prev : [...prev, uuid]))
    return (
        <div>
            <div className={styles['frame']} ref={frame}>
                {current?.apiPath && !broken.includes(current.uuid) ? (
                    <Image
                        alt={product.name}
                        fill
                        key={current.uuid}
                        onError={() => fail(current.uuid)}
                        priority
                        sizes="(max-width:720px) 88vw, 46vw"
                        src={current.apiPath}
                    />
                ) : (
                    <p>{current ? '写真を表示できません' : '写真を準備しています'}</p>
                )}
            </div>
            {photos.length > 1 && (
                <div aria-label="作品の写真" className={styles['options']} role="group">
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
            )}
        </div>
    )
}
