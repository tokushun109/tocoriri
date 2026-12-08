'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

import { healthCheck } from '@/apis/healthCheck'
import { Notice } from '@/components/layouts/Notice'

const MaintenancePage = () => {
    const router = useRouter()

    useEffect(() => {
        const checkHealthStatus = async () => {
            try {
                await healthCheck()
                // ヘルスチェックが成功した場合（メンテナンス中ではない）、トップページにリダイレクト
                router.push('/')
            } catch {
                // ヘルスチェックが失敗した場合はメンテナンスページを表示
            }
        }

        checkHealthStatus()
    }, [router])

    return <Notice state="maintenance" />
}
export default MaintenancePage
