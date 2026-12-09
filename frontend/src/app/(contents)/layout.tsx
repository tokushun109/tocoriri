import { PublicShell } from '@/components/layouts/PublicShell'

import styles from './layout.module.scss'

const DetailsLayout = ({ children }: { children: React.ReactNode }) => (
    <PublicShell>
        <div className={styles['main']}>{children}</div>
    </PublicShell>
)
export default DetailsLayout
