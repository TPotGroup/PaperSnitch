import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  CircleAlert,
  CircleHelp,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  Inbox,
  Info,
  Library,
  Link,
  MessageSquare,
  Moon,
  Network,
  Pin,
  Quote,
  Search,
  Share2,
  Sun,
  ThumbsDown,
  ThumbsUp,
  TriangleAlert,
  X,
  ZoomIn,
  ZoomOut,
  type LucideProps,
} from 'lucide-react'

// Lucide has no brand marks.
function GitHub({ size, ...props }: LucideProps) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="currentColor"
      {...props}
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  )
}

const icons = {
  search: Search,
  dark: Moon,
  light: Sun,
  library: Library,
  imports: Inbox,
  agents: Network,
  clear: X,
  previous: ArrowLeft,
  next: ArrowRight,
  expand: ChevronDown,
  show: Eye,
  hide: EyeOff,
  check: Check,
  info: Info,
  help: CircleHelp,
  warning: TriangleAlert,
  error: CircleAlert,
  paper: FileText,
  read: BookOpen,
  citation: Quote,
  discussion: MessageSquare,
  link: Link,
  external: ExternalLink,
  copy: Copy,
  share: Share2,
  download: Download,
  filter: Filter,
  zoomIn: ZoomIn,
  zoomOut: ZoomOut,
  save: Bookmark,
  pin: Pin,
  like: ThumbsUp,
  dislike: ThumbsDown,
  github: GitHub,
}

export type IconName = keyof typeof icons
export const iconNames = Object.keys(icons) as IconName[]

export const iconSizes = ['small', 'medium', 'large'] as const
type Props = {
  name: IconName
  size?: (typeof iconSizes)[number]
  label?: string
}

export function Icon({ name, size = 'medium', label }: Props) {
  const Glyph = icons[name]
  return (
    <Glyph
      size={`var(--icon-${size})`}
      strokeWidth="var(--icon-stroke)"
      aria-hidden={!label}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
      style={{ verticalAlign: 'middle', flex: 'none' }}
    />
  )
}
