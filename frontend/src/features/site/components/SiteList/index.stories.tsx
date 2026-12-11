import { ISite } from '@/features/site/type'
import { SiteType } from '@/types'

import { SiteList } from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'

const meta: Meta<typeof SiteList> = {
    component: SiteList,
    parameters: {
        layout: 'padded',
    },
    args: {
        siteType: SiteType.Sns,
        sites: [],
    },
    argTypes: {
        siteType: {
            control: { type: 'select' },
            options: [SiteType.Sns, SiteType.SalesSite],
        },
    },
}

export default meta
type Story = StoryObj<typeof SiteList>

// モックデータ
const mockSnsSites: ISite[] = [
    {
        uuid: '1',
        name: 'Instagram',
        url: 'https://example.com/instagram/tocoriri',
    },
    {
        uuid: '2',
        name: 'Twitter',
        url: 'https://example.com/twitter/tocoriri',
    },
    {
        uuid: '3',
        name: 'YouTube',
        url: 'https://www.youtube.com/channel/example',
    },
]

const mockSalesSites: ISite[] = [
    {
        uuid: '4',
        name: 'Creema',
        url: 'https://www.creema.jp/creator/1234567',
    },
    {
        uuid: '5',
        name: 'minne',
        url: 'https://example.com/minne/@tocoriri',
    },
    {
        uuid: '6',
        name: 'BASE',
        url: 'https://example.com/base/tocoriri',
    },
]

const mockSiteWithoutUrl: ISite[] = [
    {
        uuid: '7',
        name: 'Coming Soon Site',
    },
]

export const Default: Story = {}

export const EmptyState: Story = {
    args: {
        sites: [],
        siteType: SiteType.Sns,
    },
}

export const SnsList: Story = {
    args: {
        sites: mockSnsSites,
        siteType: SiteType.Sns,
    },
}

export const SalesSiteList: Story = {
    args: {
        sites: mockSalesSites,
        siteType: SiteType.SalesSite,
    },
}

export const SingleSite: Story = {
    args: {
        sites: [mockSnsSites[0]],
        siteType: SiteType.Sns,
    },
}

export const ManySites: Story = {
    args: {
        sites: [
            ...mockSnsSites,
            ...mockSalesSites,
            {
                uuid: '8',
                name: 'Pinterest',
                url: 'https://example.com/pinterest/tocoriri',
            },
            {
                uuid: '9',
                name: 'Facebook',
                url: 'https://example.com/facebook/tocoriri',
            },
        ],
        siteType: SiteType.Sns,
    },
}

export const SiteWithoutUrl: Story = {
    args: {
        sites: mockSiteWithoutUrl,
        siteType: SiteType.Sns,
    },
}

export const MixedSites: Story = {
    args: {
        sites: [...mockSnsSites.slice(0, 2), ...mockSiteWithoutUrl],
        siteType: SiteType.Sns,
    },
}

export const LongUrl: Story = {
    args: {
        sites: [
            {
                uuid: '10',
                name: 'Very Long URL Site',
                url: 'https://www.example-very-long-domain-name.com/path/to/very/long/url/with/many/parameters?param1=value1&param2=value2&param3=value3',
            },
        ],
        siteType: SiteType.SalesSite,
    },
}
