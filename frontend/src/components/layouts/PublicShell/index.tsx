import { GoogleAnalytics } from '@next/third-parties/google'

import { Footer } from '@/components/layouts/Footer'
import { Header } from '@/components/layouts/Header'

import { PublicMain } from './PublicMain'
import styles from './styles.module.scss'

type Props = { children: React.ReactNode; isLinkPage?: boolean; track?: boolean }

export const PublicShell = ({ children, track = true, isLinkPage = false }: Props) => (
    <div className={styles['shell']} data-links={isLinkPage || undefined}>
        <Header isLinkPage={isLinkPage} />
        <PublicMain>{children}</PublicMain>
        {isLinkPage ? <footer className={styles['copyright']}>© tocoriri</footer> : <Footer />}
        {track && process.env.GOOGLE_TAG && <GoogleAnalytics gaId={process.env.GOOGLE_TAG} />}
    </div>
)
