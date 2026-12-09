import { Notice } from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof Notice> = {
    component: Notice,
    args: { state: 'missing' },
    parameters: { nextjs: { appDirectory: true }, layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof Notice>
export const Default: Story = {}
export const Failure: Story = { args: { state: 'failure' } }
export const Maintenance: Story = { args: { state: 'maintenance' } }
