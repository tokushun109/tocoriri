import { Notice } from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof Notice> = { component: Notice, parameters: { nextjs: { appDirectory: true }, layout: 'fullscreen' } }
export default meta
type Story = StoryObj<typeof Notice>
export const Missing: Story = { args: { state: 'missing' } }
export const Failure: Story = { args: { state: 'failure' } }
export const Maintenance: Story = { args: { state: 'maintenance' } }
