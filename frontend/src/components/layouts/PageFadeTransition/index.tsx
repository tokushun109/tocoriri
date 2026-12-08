'use client'

import { AnimatePresence, motion } from 'motion/react'
import { usePathname } from 'next/navigation'

import { NavigationType } from '@/types'

import { FrozenRouter } from './components'

interface Props {
    children: React.ReactNode
}

export const PageFadeTransition = ({ children }: Props) => {
    const pathname = usePathname() as NavigationType

    // 公開ページは各画面で遷移を制御し、管理画面の演出を維持する。
    if (!pathname.startsWith('/admin')) return children

    return (
        <div>
            <AnimatePresence mode="wait">
                <motion.div
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    key={pathname}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                >
                    <FrozenRouter>{children}</FrozenRouter>
                </motion.div>
            </AnimatePresence>
        </div>
    )
}
