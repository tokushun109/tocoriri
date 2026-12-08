import AboutTemplate from '.'

import type { Meta, StoryObj } from '@storybook/nextjs-vite'
const meta: Meta<typeof AboutTemplate> = { component: AboutTemplate, parameters: { nextjs: { appDirectory: true } } }
export default meta
export const Default: StoryObj<typeof AboutTemplate> = {}
