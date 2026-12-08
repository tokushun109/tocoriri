'use client'

import { Facebook, X } from '@mui/icons-material'

import styles from './styles.module.scss'

interface Props {
    url?: string
}

export const ShareButtons = ({ url }: Props) => {
    const getShareUrl = (): string => {
        if (url) {
            return url
        }
        // クライアントサイドでのみ実行
        if (typeof window !== 'undefined') {
            return window.location.href
        }
        return ''
    }

    const shareUrl = getShareUrl()

    const handleXShare = () => {
        const xShareUrl = `https://twitter.com/share?url=${encodeURIComponent(shareUrl)}`
        window.open(xShareUrl, '_blank', 'nofollow')
    }

    const handleFacebookShare = () => {
        const facebookShareUrl = `https://www.facebook.com/share.php?u=${encodeURIComponent(shareUrl)}`
        window.open(facebookShareUrl, '_blank', 'nofollow,noopener')
    }

    return (
        <div className={styles['container']}>
            <div className={styles['icon-area']}>
                <div>
                    <button aria-label="X(Twitter)でシェア" className={styles['share-button']} onClick={handleXShare} type="button">
                        <X fontSize="inherit" />
                    </button>
                </div>
                <div>
                    <button aria-label="Facebookでシェア" className={styles['share-button']} onClick={handleFacebookShare} type="button">
                        <Facebook fontSize="inherit" />
                    </button>
                </div>
            </div>
        </div>
    )
}
