import { ShellLegal } from '@/components/marketing/shell'

export function SiteFrame({ children }: { children: React.ReactNode; themed?: boolean }) {
  return <ShellLegal>{children}</ShellLegal>
}
