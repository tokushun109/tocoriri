import { NextConfig } from 'next'

const defaultApiBaseUrl = 'http://localhost:8080/api'
const apiBaseUrl = process.env.API_BASE_URL ? process.env.API_BASE_URL : defaultApiBaseUrl
const browserBaseUrl = process.env.BROWSER_BASE_URL ? process.env.BROWSER_BASE_URL : defaultApiBaseUrl
const domainUrl = process.env.DOMAIN_URL ? process.env.DOMAIN_URL : `http://localhost:${process.env.PORT ? process.env.PORT : '3000'}`
const isProduction = process.env.NODE_ENV === 'production'
const defaultImageSourceUrls = ['http://localhost', 'http://minio', domainUrl, 'https://tku-api-ck57lb-prod.s3.ap-northeast-1.amazonaws.com']
const imageSourceUrls = process.env.IMAGE_SOURCE_URLS
    ? process.env.IMAGE_SOURCE_URLS.split(',')
          .map((url) => url.trim())
          .filter(Boolean)
    : defaultImageSourceUrls

/** URL文字列からCSPに利用するoriginを抽出する。 */
const getOrigin = (url: string): string | undefined => {
    try {
        return new URL(url, domainUrl).origin
    } catch {
        return undefined
    }
}

/** 配列の重複値を取り除く。 */
const unique = (values: string[]): string[] => Array.from(new Set(values))

const apiOrigins = unique([apiBaseUrl, browserBaseUrl].map((url) => getOrigin(url)).filter((origin): origin is string => Boolean(origin)))
const imageOrigins = unique(imageSourceUrls.map((url) => getOrigin(url)).filter((origin): origin is string => Boolean(origin)))

/** originがHTTPSで配信されるかを判定する。 */
const isHttpsOrigin = (origin: string): boolean => {
    try {
        return new URL(origin).protocol === 'https:'
    } catch {
        return false
    }
}

/** HTTPS配信だけで構成される本番環境かを判定する。 */
const shouldUpgradeInsecureRequests = (): boolean => {
    const pageOrigin = getOrigin(domainUrl)
    const subresourceOrigins = unique([...apiOrigins, ...imageOrigins])

    return Boolean(pageOrigin) && isProduction && isHttpsOrigin(pageOrigin as string) && subresourceOrigins.every((origin) => isHttpsOrigin(origin))
}

/** originをCSPのsource表記へ変換する。 */
const toContentSecurityPolicySource = (origin: string): string => {
    const url = new URL(origin)

    if (url.protocol === 'http:' && ['localhost', 'minio'].includes(url.hostname)) {
        return `${url.protocol}//${url.hostname}:*`
    }

    return origin
}

const imageContentSecurityPolicySources = unique(imageOrigins.map((origin) => toContentSecurityPolicySource(origin)))

const imageRemotePatterns = imageOrigins.map((origin) => {
    const url = new URL(origin)

    return {
        protocol: url.protocol.replace(':', '') as 'http' | 'https',
        hostname: url.hostname,
        pathname: '**',
    }
})

/** Next.jsレスポンスに設定するCSP文字列を生成する。 */
const buildContentSecurityPolicy = (): string => {
    const scriptSources = ["'self'", "'unsafe-inline'", 'https://www.googletagmanager.com', 'https://www.google-analytics.com']
    const connectSources = ["'self'", ...apiOrigins, 'https://www.google-analytics.com', 'https://region1.google-analytics.com']

    if (!isProduction) {
        scriptSources.push("'unsafe-eval'")
        connectSources.push('http://localhost:*', 'ws://localhost:*')
    }

    const directives = [
        ['default-src', "'self'"],
        ['base-uri', "'self'"],
        ['object-src', "'none'"],
        ['frame-ancestors', "'none'"],
        ['form-action', "'self'"],
        ['script-src', ...scriptSources],
        ['style-src', "'self'", "'unsafe-inline'"],
        [
            'img-src',
            "'self'",
            'data:',
            'blob:',
            ...imageContentSecurityPolicySources,
            'https://www.google-analytics.com',
            'https://www.googletagmanager.com',
        ],
        ['font-src', "'self'", 'data:'],
        ['connect-src', ...connectSources],
        ['media-src', "'self'", 'blob:'],
        ['worker-src', "'self'", 'blob:'],
        ['manifest-src', "'self'"],
        ...(shouldUpgradeInsecureRequests() ? [['upgrade-insecure-requests']] : []),
    ]

    return directives.map((directive) => directive.join(' ')).join('; ')
}

const nextConfig: NextConfig = {
    distDir: process.env.NEXT_DIST_DIR || '.next',
    output: 'standalone',
    async headers() {
        return [
            {
                source: '/:path*',
                headers: [
                    {
                        key: 'Content-Security-Policy',
                        value: buildContentSecurityPolicy(),
                    },
                ],
            },
        ]
    },
    sassOptions: {
        prependData: '@use "sass:color"; @use "@/styles/variables.scss" as *; @use "@/styles/mixins.scss" as *; @use "@/styles/layouts.scss" as *;',
    },
    images: {
        remotePatterns: imageRemotePatterns,
    },
    env: {
        API_BASE_URL: apiBaseUrl,
        BROWSER_BASE_URL: browserBaseUrl,
        DOMAIN_URL: domainUrl,
        COOKIE_DOMAIN_URL: process.env.COOKIE_DOMAIN_URL,
        GOOGLE_TAG: process.env.GOOGLE_TAG,
    },
}

module.exports = nextConfig
