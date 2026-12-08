'use client'

import Image, { type ImageProps } from 'next/image'
import { useState, type ReactNode } from 'react'

// 小さい写真と大きい写真は同じURLでも別々に読み込まれるため、表示枠ごとに失敗を扱う。
export const Photo = ({ fallback, ...props }: ImageProps & { fallback: ReactNode }) => {
    const [failedSrc, setFailedSrc] = useState<ImageProps['src'] | null>(null)
    if (!props.src || props.src === failedSrc) return fallback
    return <Image {...props} alt={props.alt} onError={() => setFailedSrc(props.src)} />
}
