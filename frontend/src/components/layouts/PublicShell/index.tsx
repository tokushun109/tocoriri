import { GoogleAnalytics } from '@next/third-parties/google'

import { Footer } from '@/components/layouts/Footer'
import { Header } from '@/components/layouts/Header'

import styles from './styles.module.scss'

export const PublicShell = ({ children }: { children: React.ReactNode }) => (
    <div className={styles['shell']}>
        <Header />
        <main>{children}</main>
        <Footer />
        {process.env.GOOGLE_TAG && <GoogleAnalytics gaId={process.env.GOOGLE_TAG} />}
    </div>
)
