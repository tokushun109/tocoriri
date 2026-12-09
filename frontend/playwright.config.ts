import { defineConfig } from '@playwright/test'

const siteUrl = 'http://127.0.0.1:3410'
const apiUrl = 'http://127.0.0.1:3411/api'

export default defineConfig({
    testDir: './e2e',
    reporter: 'list',
    use: { baseURL: siteUrl, browserName: 'chromium', contextOptions: { reducedMotion: 'reduce' }, trace: 'retain-on-failure' },
    projects: [
        { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
        { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    ],
    webServer: [
        {
            name: 'E2E API fixture',
            command: 'node e2e/fixtures/api.mjs',
            url: `${apiUrl}/health_check`,
            env: { API_BASE_URL: apiUrl, DOMAIN_URL: siteUrl },
        },
        {
            name: 'E2E Next.js',
            command: 'pnpm exec next dev --hostname 127.0.0.1 --port 3410',
            url: `${siteUrl}/product`,
            env: {
                API_BASE_URL: apiUrl,
                BROWSER_BASE_URL: apiUrl,
                DOMAIN_URL: siteUrl,
                GOOGLE_TAG: '',
                NEXT_DIST_DIR: '.next-e2e',
                NEXT_TELEMETRY_DISABLED: '1',
            },
        },
    ],
})
