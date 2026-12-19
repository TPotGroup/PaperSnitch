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
} from 'lucide-react'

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
