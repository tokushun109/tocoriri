import { PublicShell } from '@/components/layouts/PublicShell'

import { SHOP_LINKS, SOCIAL_LINKS } from '../constants'

import LinkTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof LinkTemplate> = {
    component: LinkTemplate,
    parameters: { layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/link' } } },
    decorators: [
        (Story) => (
            <PublicShell isLinkPage track={false}>
                <Story />
            </PublicShell>
        ),
    ],
}
export default meta
export const Default: StoryObj<typeof LinkTemplate> = { args: { shopLinks: SHOP_LINKS, socialLinks: SOCIAL_LINKS } }
