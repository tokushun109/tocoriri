import { GoogleAnalytics } from '@next/third-parties/google'

import { Footer } from '@/components/layouts/Footer'
import { Header } from '@/components/layouts/Header'

import { PublicMain } from './PublicMain'
import styles from './styles.module.scss'

export const PublicShell = ({ children, track = true }: { children: React.ReactNode; track?: boolean }) => (
    <div className={styles['shell']}>
        <Header />
        <PublicMain>{children}</PublicMain>
        <Footer />
        {track && process.env.GOOGLE_TAG && <GoogleAnalytics gaId={process.env.GOOGLE_TAG} />}
    </div>
)
