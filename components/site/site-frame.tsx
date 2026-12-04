import { Shell } from '@/components/marketing/shell'

export function SiteFrame({ children }: { children: React.ReactNode; themed?: boolean }) {
  return <Shell>{children}</Shell>
}
