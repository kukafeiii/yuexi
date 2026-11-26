/**
 * 应用元信息。改版本号 / 联系方式只改这里。
 * GITHUB_URL 留空时，「关于」里显示「未配置」，不会渲染成可点链接。
 */
export const APP_VERSION = '0.3.2'

/** GitHub 仓库地址，例如 https://github.com/your-name/yuexi */
export const GITHUB_URL: string = 'https://github.com/kukafeiii/yuexi'

/** 显示用的短地址，留空时自动从 GITHUB_URL 推导 */
export const GITHUB_LABEL: string = ''

export function githubLabel(): string {
  if (GITHUB_LABEL) return GITHUB_LABEL
  if (!GITHUB_URL) return ''
  return GITHUB_URL.replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/$/, '')
}

export function openGithub(): void {
  if (!GITHUB_URL) return
  window.open(GITHUB_URL, '_blank', 'noopener,noreferrer')
}
