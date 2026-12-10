import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  CalendarClock,
  ChevronDown,
  Crown,
  Download,
  ExternalLink,
  FileAudio2,
  FileImage,
  FileText,
  FileVideo2,
  Film,
  FolderOpen,
  Globe2,
  Hash,
  Headphones,
  Heart,
  HelpCircle,
  Link2,
  Loader2,
  Lock,
  LogIn,
  MessageCircle,
  MessagesSquare,
  MicVocal,
  Music2,
  Newspaper,
  Palette,
  Paperclip,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  Vote,
  X,
} from 'lucide-react';
import { soundManager } from '../utils/audio';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { VAULT_FOLDER_IDS } from '../utils/drive';
import {
  DROP_SCHEDULE,
  LOUNGE_CHAT_CHANNELS,
  LOUNGE_MAX_UPLOAD_BYTES,
  LOUNGE_MAX_UPLOAD_MB,
  LOUNGE_UPLOAD_ACCEPT,
  SHOWCASE_CATEGORIES,
  isDropLive,
  type LoungeChatChannelId,
  type LoungePostType,
  type RoadmapDrop,
  type ShowcaseCategoryType,
} from '../data/pioneerVault';

interface PioneerLoungeProps {
  isMember: boolean;
  isAuthenticated: boolean;
  userId?: string | null;
  userEmail?: string | null;
  userRole?: string | null;
  isArtist?: boolean;
  userPlanetName?: string | null;
  userDisplayName: string;
  onOpenAuthModal: () => void;
  onOpenUpgradeModal: (reason: string) => void;
  onNavigateToVault: (folderId?: string) => void;
  onNavigateToGovernance?: () => void;
  onNavigateToPlanets?: () => void;
}

type LoungeRoleBadge =
  | 'FOUNDER · ODI'
  | 'AGENT · WEEKLY DROP'
  | 'PIONEER MEMBER'
  | 'ARTIST'
  | 'PIONEER';

interface VerifiedSafeLink {
  url: string;
  domain: string;
  label: string;
  trusted: boolean;
}

interface LoungeAttachment {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  kind: 'image' | 'audio' | 'video';
  url: string;
}

interface LoungeLinkPreview {
  url: string;
  domain: string;
  kind: 'soundcloud' | 'youtube' | 'drive' | 'instagram' | 'other';
  title: string | null;
  description: string | null;
  imageUrl: string | null;
  siteName: string | null;
  status: 'ok' | 'partial' | 'unavailable';
}

interface LoungeChatMessage {
  id: string;
  channel: LoungeChatChannelId;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  body: string;
  safeLinks?: VerifiedSafeLink[];
  newsTitle?: string;
  newsCategoryTag?: string;
  newsHighlights?: string[];
  relatedVaultFolder?: string;
  createdAt: string;
}

interface LoungeShowcaseReply {
  id: string;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  body: string;
  createdAt: string;
}

interface LoungeShowcasePost {
  id: string;
  postType: LoungePostType;
  authorId: string;
  authorName: string;
  roleBadge: LoungeRoleBadge;
  planetTag?: string | null;
  isFounder: boolean;
  title: string;
  category: ShowcaseCategoryType;
  mediaUrl?: string | null;
  attachment?: LoungeAttachment | null;
  linkPreview?: LoungeLinkPreview | null;
  pitch: string;
  feedbackQuestion: string;
  likesCount: number;
  hasLiked: boolean;
  replies: LoungeShowcaseReply[];
  odiReplied: boolean;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

interface LoungeStats {
  totalMessages: number;
  totalShowcasePosts: number;
  studioFeedbackCount: number;
  uniqueContributors: number;
}

type WallTypeFilter = 'all' | 'question' | 'feedback';
type WallStatusFilter = 'all' | 'needs-reply' | 'odi-replied' | 'with-media';
type WallSort = 'newest' | 'oldest';

const LINK_KIND_LABEL: Record<string, string> = {
  soundcloud: 'SoundCloud',
  youtube: 'YouTube',
  drive: 'Drive',
  instagram: 'Instagram',
  other: 'Other link',
};

function safeDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return 'link';
  }
}

const LinkPreviewCard: React.FC<{ url: string; preview?: LoungeLinkPreview | null }> = ({ url, preview }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const domain = preview?.domain || safeDomain(url);
  const kindLabel = LINK_KIND_LABEL[preview?.kind || 'other'];
  const title = preview?.title || null;
  const showImage = Boolean(preview?.imageUrl) && !imgFailed;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-stretch gap-0 rounded-xl overflow-hidden bg-black/45 border border-cyan-400/30 hover:border-cyan-300/60 transition-colors max-w-full"
    >
      {showImage && (
        <img
          src={preview!.imageUrl as string}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-24 sm:w-32 shrink-0 object-cover bg-black/60 border-r border-white/10"
        />
      )}
      <div className="min-w-0 flex-1 px-3 py-2.5 space-y-1">
        <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-mono">
          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/35 text-cyan-200 font-bold uppercase">{kindLabel}</span>
          <span className="text-white/50 truncate">{preview?.siteName || domain}</span>
        </div>
        <div className="text-xs sm:text-[13px] font-display font-bold text-white leading-snug break-words line-clamp-2">
          {title || `Open link on ${domain}`}
        </div>
        {preview?.description && (
          <p className="text-[11px] text-white/60 font-sans leading-snug line-clamp-2 break-words">{preview.description}</p>
        )}
        <div className="flex items-center gap-1 text-[10px] font-mono text-cyan-300/90">
          <ExternalLink className="w-3 h-3 shrink-0" />
          <span className="truncate">{domain}</span>
        </div>
      </div>
    </a>
  );
};

const POLL_INTERVAL_MS = 5000;

const ROADMAP_ICONS: Record<RoadmapDrop['kind'], React.ElementType> = {
  audio: MicVocal,
  video: Film,
  art: BookOpen,
  session: Headphones,
};

const CATEGORY_META: Record<
  ShowcaseCategoryType,
  { icon: React.ElementType; pill: string }
> = {
  'Visualizer 2D': {
    icon: Film,
    pill: 'bg-sky-950/80 border-sky-400/40 text-sky-200',
  },
  Remix: {
    icon: Music2,
    pill: 'bg-cyan-950/80 border-cyan-400/35 text-cyan-200',
  },
  Beat: {
    icon: Headphones,
    pill: 'bg-purple-950/80 border-purple-400/35 text-purple-200',
  },
  Vocals: {
    icon: MicVocal,
    pill: 'bg-amber-950/80 border-amber-400/35 text-amber-200',
  },
  'Visual Art': {
    icon: Palette,
    pill: 'bg-pink-950/80 border-pink-400/35 text-pink-200',
  },
  Lore: {
    icon: ScrollText,
    pill: 'bg-emerald-950/80 border-emerald-400/35 text-emerald-200',
  },
};

function getRoleBadgeStyle(badge: LoungeRoleBadge): string {
  switch (badge) {
    case 'FOUNDER · ODI':
      return 'bg-amber-400/20 border-amber-300/60 text-amber-200';
    case 'AGENT · WEEKLY DROP':
      return 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200';
    case 'PIONEER MEMBER':
      return 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200';
    case 'ARTIST':
      return 'bg-purple-500/15 border-purple-400/40 text-purple-200';
    default:
      return 'bg-cyan-500/12 border-cyan-400/30 text-cyan-200';
  }
}

const CLIENT_URL_PATTERN = /\bhttps?:\/\/[^\s<>"'`)\]]+/gi;
const CLIENT_BLOCKED_EXT_RX =
  /\.(?:exe|bat|cmd|scr|msi|dmg|pkg|js|mjs|cjs|vbs|vbe|ps1|psm1|apk|iso|sh|command|app|com|pif|dll|jar|hta|reg|zip|rar|7z|tar|gz)(?:$|[/?#&])/i;

function stripUrlsFromChatText(body: string, safeLinks?: VerifiedSafeLink[]): string {
  if (!safeLinks || safeLinks.length === 0) return body;
  let cleaned = body;
  for (const link of safeLinks) {
    cleaned = cleaned.replace(link.url, '').trim();
  }
  return cleaned.replace(/\s{2,}/g, ' ').replace(/[:\-–]\s*$/, '').trim();
}

function getInitials(name: string): string {
  const parts = String(name || 'P')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'P';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function formatLinkHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return 'Open Link';
  }
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function getBearerToken(): Promise<string> {
  if (typeof window === 'undefined') return '';
  let token = localStorage.getItem('akinoya_session_token') || '';
  if (!token && isSupabaseConfigured) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data?.session?.access_token) {
        token = data.session.access_token;
      }
    } catch {}
  }
  return token;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await getBearerToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export const PioneerLounge: React.FC<PioneerLoungeProps> = ({
  isMember,
  isAuthenticated,
  userId,
  userEmail,
  userRole,
  isArtist = false,
  userPlanetName,
  userDisplayName,
  onOpenAuthModal,
  onOpenUpgradeModal,
  onNavigateToVault,
  onNavigateToGovernance,
  onNavigateToPlanets,
}) => {
  const isFounderUser = Boolean(userRole && String(userRole).toUpperCase() === 'CREATOR');
  const hasMemberAccess = Boolean(isMember || isFounderUser);

  // Live Lounge State (synced from /api/lounge/state)
  const [activeChannel, setActiveChannel] = useState<LoungeChatChannelId>('lounge');
  const [messages, setMessages] = useState<LoungeChatMessage[]>([]);
  const [showcasePosts, setShowcasePosts] = useState<LoungeShowcasePost[]>([]);
  const [channelCounts, setChannelCounts] = useState<Record<LoungeChatChannelId, number>>({
    lounge: 0,
    'visualizers-2d': 0,
    feedback: 0,
    news: 0,
  });
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Chat composer & safe-link scanner state
  const [chatInput, setChatInput] = useState('');
  const [chatScanning, setChatScanning] = useState(false);
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [bookmarkedNewsIds, setBookmarkedNewsIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem('akinoya_lounge_news_bookmarks');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [reactedNewsIds, setReactedNewsIds] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = localStorage.getItem('akinoya_lounge_news_reactions');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Showcase & Production Q&A Wall state
  const [wallTypeFilter, setWallTypeFilter] = useState<WallTypeFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ShowcaseCategoryType>('All');
  const [statusFilter, setStatusFilter] = useState<WallStatusFilter>('all');
  const [sortMode, setSortMode] = useState<WallSort>('newest');
  const [wallSearch, setWallSearch] = useState('');
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [composerMode, setComposerMode] = useState<LoungePostType>('feedback');
  const [workTitle, setWorkTitle] = useState('');
  const [workCategory, setWorkCategory] = useState<ShowcaseCategoryType>('Visualizer 2D');
  const [workUrl, setWorkUrl] = useState('');
  const [workPitch, setWorkPitch] = useState('');
  const [workQuestion, setWorkQuestion] = useState('');
  const [uploadedAttachment, setUploadedAttachment] = useState<LoungeAttachment | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [workSubmitting, setWorkSubmitting] = useState(false);
  const [workError, setWorkError] = useState<string | null>(null);
  const [workSuccess, setWorkSuccess] = useState<string | null>(null);

  // Per-post replies & likes state
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [activeReplyPostId, setActiveReplyPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySubmittingId, setReplySubmittingId] = useState<string | null>(null);
  const [replyErrorByPost, setReplyErrorByPost] = useState<Record<string, string | null>>({});
  const [likingId, setLikingId] = useState<string | null>(null);

  const etagRef = useRef<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const replyInputRef = useRef<HTMLInputElement | null>(null);
  const showcaseSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const now = useMemo(() => new Date(), []);

  const hasPersonalName =
    isAuthenticated &&
    Boolean(userDisplayName) &&
    !userDisplayName.toLowerCase().includes('patron member');
  const firstName = hasPersonalName ? userDisplayName.trim().split(/\s+/)[0] : '';

  const buildActorPayload = useCallback(
    () => ({
      userId: userId || undefined,
      email: userEmail || undefined,
      authorName: hasPersonalName ? userDisplayName : undefined,
      role: userRole || undefined,
      isMember,
      isArtist,
      planetTag: userPlanetName || undefined,
    }),
    [userId, userEmail, hasPersonalName, userDisplayName, userRole, isMember, isArtist, userPlanetName]
  );

  const fetchLoungeState = useCallback(
    async (opts?: { force?: boolean; manualSpinner?: boolean }) => {
      if (opts?.manualSpinner) setIsRefreshing(true);
      try {
        const qs = new URLSearchParams();
        if (userId) qs.set('viewerId', userId);
        if (userEmail) qs.set('viewerEmail', userEmail);

        const headers: Record<string, string> = {};
        const token = await getBearerToken();
        if (token) {
          headers.Authorization = `Bearer ${token}`;
        }
        if (!opts?.force && etagRef.current) {
          headers['If-None-Match'] = etagRef.current;
        }

        const res = await fetch(`/api/lounge/state?${qs.toString()}`, { headers });
        if (res.status === 304) {
          setIsInitialLoading(false);
          return;
        }
        if (!res.ok) return;

        const nextEtag = res.headers.get('etag');
        if (nextEtag) etagRef.current = nextEtag;

        const data = await res.json();
        if (data?.success) {
          if (Array.isArray(data.messages)) setMessages(data.messages);
          if (Array.isArray(data.showcase)) setShowcasePosts(data.showcase);
          if (data.channelCounts) setChannelCounts(data.channelCounts);
        }
      } catch {
        // Silent retry on next polling cycle
      } finally {
        setIsInitialLoading(false);
        if (opts?.manualSpinner) setIsRefreshing(false);
      }
    },
    [userId, userEmail]
  );

  // Initial load + live polling every 5s while tab is visible
  useEffect(() => {
    etagRef.current = null;
    fetchLoungeState({ force: true });

    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      fetchLoungeState();
    }, POLL_INTERVAL_MS);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        fetchLoungeState();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [fetchLoungeState]);

  const activeChannelMeta = useMemo(
    () => LOUNGE_CHAT_CHANNELS.find((c) => c.id === activeChannel) || LOUNGE_CHAT_CHANNELS[0],
    [activeChannel]
  );

  // Ensure non-members can never remain on the member-only #news channel
  useEffect(() => {
    if (!hasMemberAccess && activeChannel === 'news') {
      setActiveChannel('lounge');
    }
  }, [hasMemberAccess, activeChannel]);

  const toggleNewsBookmark = (dropId: string) => {
    soundManager.playTone(680, 0.04);
    setBookmarkedNewsIds((prev) => {
      const next = { ...prev, [dropId]: !prev[dropId] };
      try {
        localStorage.setItem('akinoya_lounge_news_bookmarks', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const toggleNewsReaction = (dropId: string) => {
    soundManager.playTone(740, 0.04);
    setReactedNewsIds((prev) => {
      const next = { ...prev, [dropId]: !prev[dropId] };
      try {
        localStorage.setItem('akinoya_lounge_news_reactions', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const visibleMessages = useMemo(() => {
    if (activeChannel === 'news' && !hasMemberAccess) return [];
    const list = messages.filter((m) => m.channel === activeChannel);
    if (activeChannel === 'news') {
      return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [messages, activeChannel, hasMemberAccess]);

  const filteredShowcase = useMemo(() => {
    const q = wallSearch.trim().toLowerCase();
    const list = showcasePosts.filter((p) => {
      if (wallTypeFilter === 'question' && p.postType !== 'question') return false;
      if (wallTypeFilter === 'feedback' && p.postType !== 'feedback') return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (statusFilter === 'needs-reply' && p.odiReplied) return false;
      if (statusFilter === 'odi-replied' && !p.odiReplied) return false;
      if (statusFilter === 'with-media' && !p.mediaUrl && !p.attachment) return false;
      if (q) {
        const hay = `${p.authorName} ${p.title} ${p.category} ${p.pitch} ${p.feedbackQuestion} ${p.linkPreview?.title || ''} ${p.linkPreview?.domain || ''} ${p.attachment?.originalName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const pinned = list.filter((p) => p.pinned);
    const rest = list.filter((p) => !p.pinned);
    if (sortMode === 'oldest') {
      rest.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    } else {
      rest.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return [...pinned, ...rest];
  }, [showcasePosts, wallTypeFilter, categoryFilter, statusFilter, sortMode, wallSearch]);

  const hasActiveWallFilters =
    wallTypeFilter !== 'all' ||
    categoryFilter !== 'All' ||
    statusFilter !== 'all' ||
    sortMode !== 'newest' ||
    wallSearch.trim().length > 0;

  const handleResetWallFilters = () => {
    setWallTypeFilter('all');
    setCategoryFilter('All');
    setStatusFilter('all');
    setSortMode('newest');
    setWallSearch('');
  };

  const activeReplyPost = useMemo(() => {
    if (activeReplyPostId) {
      const exact =
        filteredShowcase.find((p) => p.id === activeReplyPostId) ||
        showcasePosts.find((p) => p.id === activeReplyPostId);
      if (exact) return exact;
    }
    return filteredShowcase.find((p) => !p.odiReplied) || filteredShowcase[0] || showcasePosts[0] || null;
  }, [activeReplyPostId, filteredShowcase, showcasePosts]);

  const handleSelectReplyPost = (postId: string) => {
    soundManager.playTone(620, 0.04);
    setActiveReplyPostId(postId);
    setExpandedPostIds((prev) => ({ ...prev, [postId]: true }));
    if (hasMemberAccess) {
      requestAnimationFrame(() => {
        replyInputRef.current?.focus({ preventScroll: true });
      });
    }
  };

  const scrollChatToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      const el = chatScrollRef.current;
      if (el) {
        el.scrollTop = activeChannel === 'news' ? 0 : el.scrollHeight;
      }
    });
  }, [activeChannel]);

  useEffect(() => {
    scrollChatToBottom();
  }, [activeChannel, visibleMessages.length, scrollChatToBottom]);

  const handleJumpToChat = () => {
    soundManager.playTone(620, 0.05);
    setActiveChannel('lounge');
    chatInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      if (isAuthenticated) chatInputRef.current?.focus();
    }, 260);
  };

  const openComposer = (mode: LoungePostType) => {
    soundManager.playTone(660, 0.05);
    if (!hasMemberAccess) {
      onOpenUpgradeModal(
        mode === 'question'
          ? 'Join Äkinoya as a Pioneer Member to ask Odi production questions and get personal studio replies.'
          : 'Join Äkinoya as a Pioneer Member to share work, upload drafts, and receive personal studio feedback.'
      );
      return;
    }
    setComposerMode(mode);
    if (mode === 'question') {
      setWorkCategory('Visualizer 2D');
    }
    setWorkError(null);
    setUploadError(null);
    setIsShareOpen(true);
    requestAnimationFrame(() => {
      showcaseSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    if (!isAuthenticated) {
      onOpenAuthModal();
      return;
    }

    if (file.size === 0) {
      setUploadError('The selected file is empty.');
      return;
    }

    if (file.size > LOUNGE_MAX_UPLOAD_BYTES) {
      setUploadError(
        `Direct file uploads are capped at ${LOUNGE_MAX_UPLOAD_MB} MB. For larger audio/video exports, paste a Drive, SoundCloud, or YouTube link below.`
      );
      return;
    }

    setIsUploadingFile(true);
    try {
      const token = await getBearerToken();
      const headers: Record<string, string> = {
        'Content-Type': file.type || 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      if (userId) headers['X-User-Id'] = userId;
      if (userEmail) headers['X-User-Email'] = userEmail;
      if (hasPersonalName) headers['X-User-Name'] = userDisplayName;

      const res = await fetch('/api/lounge/upload', {
        method: 'POST',
        headers,
        body: file,
      });

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success || !json?.attachment) {
        setUploadError(json?.error || 'Could not upload file. Check format (PNG/JPG/WebP/MP3/WAV/MP4, max 4 MB).');
        return;
      }

      setUploadedAttachment(json.attachment);
      soundManager.playTone(780, 0.05);
    } catch {
      setUploadError('Upload connection hiccup — please try again.');
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    setChatError(null);
    if (!hasMemberAccess) {
      onOpenUpgradeModal('Become a Pioneer Member to chat live with Odi and fellow Pioneers.');
      return;
    }
    if (activeChannel === 'news' && !isFounderUser) {
      setChatError('Posting in #news is reserved for Odi Selis & weekly studio drops.');
      return;
    }
    const text = chatInput.trim();
    if (!text || chatSending || chatScanning) return;

    // Client-side instant guard against non-HTTPS or executable links + server-side /api/scan-link check
    const detectedUrls = text.match(CLIENT_URL_PATTERN) || [];
    if (/\b(?:javascript|data|vbscript|file):/i.test(text)) {
      setChatError('Unsafe URL protocol blocked. Only verified https:// links are allowed in chat.');
      return;
    }
    for (const rawUrl of detectedUrls) {
      if (rawUrl.toLowerCase().startsWith('http://')) {
        setChatError('Only secure https:// links are permitted in Live Pioneer Chat.');
        return;
      }
      if (CLIENT_BLOCKED_EXT_RX.test(rawUrl)) {
        setChatError('Direct executable or archive downloads are blocked in Live Pioneer Chat. Share a streaming or preview link instead.');
        return;
      }
    }

    if (detectedUrls.length > 0) {
      setChatScanning(true);
      try {
        const scanRes = await fetch('/api/scan-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        const scanJson = await scanRes.json().catch(() => null);
        if (!scanRes.ok || !scanJson?.safe) {
          setChatError(
            scanJson?.blockedReason ||
              scanJson?.error ||
              'Link flagged by security scan — please share a verified https:// creator link.'
          );
          return;
        }
      } catch {
        setChatError('Unable to verify link safety right now. Please try again in a moment.');
        return;
      } finally {
        setChatScanning(false);
      }
    }

    setChatSending(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/lounge/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          channel: activeChannel,
          body: text,
          ...buildActorPayload(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setChatError(json?.error || 'Could not send your message. Please try again.');
        return;
      }
      if (json.message) {
        setMessages((prev) => [...prev, json.message]);
        setChannelCounts((prev) => ({
          ...prev,
          [activeChannel]: (prev[activeChannel] || 0) + 1,
        }));
      }
      setChatInput('');
      etagRef.current = null;
      soundManager.playTone(760, 0.05);
      scrollChatToBottom();
    } catch {
      setChatError('Connection hiccup — please try sending again.');
    } finally {
      setChatSending(false);
    }
  };

  const handlePublishWork = async (e: React.FormEvent) => {
    e.preventDefault();
    setWorkError(null);
    setWorkSuccess(null);

    if (!isAuthenticated) {
      onOpenAuthModal();
      return;
    }
    if (workSubmitting || isUploadingFile) return;

    setWorkSubmitting(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/lounge/showcase', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          postType: composerMode,
          title: workTitle.trim(),
          category: workCategory,
          mediaUrl: workUrl.trim() || undefined,
          attachment: uploadedAttachment || undefined,
          pitch: workPitch.trim(),
          feedbackQuestion: workQuestion.trim(),
          ...buildActorPayload(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setWorkError(json?.error || 'Could not publish right now. Check the fields and try again.');
        return;
      }
      if (json.post) {
        setShowcasePosts((prev) => {
          const pinned = prev.filter((p) => p.pinned);
          const rest = prev.filter((p) => !p.pinned);
          return [...pinned, json.post, ...rest];
        });
        setExpandedPostIds((prev) => ({ ...prev, [json.post.id]: true }));
      }
      setWorkTitle('');
      setWorkUrl('');
      setWorkPitch('');
      setWorkQuestion('');
      setUploadedAttachment(null);
      setUploadError(null);
      setIsShareOpen(false);
      setWallTypeFilter('all');
      setCategoryFilter('All');
      setWorkSuccess(
        composerMode === 'question'
          ? 'Your production question is live! Odi & fellow Pioneers can now reply directly below.'
          : 'Your upload is live on the Feedback Wall! Odi & fellow Pioneers can now review and reply.'
      );
      etagRef.current = null;
      soundManager.playTone(840, 0.06);
    } catch {
      setWorkError('Connection hiccup — please try again.');
    } finally {
      setWorkSubmitting(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!isAuthenticated) {
      onOpenAuthModal();
      return;
    }
    if (likingId === postId) return;
    setLikingId(postId);
    soundManager.playTone(700, 0.04);

    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/lounge/showcase/${encodeURIComponent(postId)}/like`, {
        method: 'POST',
        headers,
        body: JSON.stringify(buildActorPayload()),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.success) {
        setShowcasePosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, likesCount: json.likesCount, hasLiked: json.hasLiked }
              : p
          )
        );
        etagRef.current = null;
      }
    } finally {
      setLikingId(null);
    }
  };

  const handlePostReply = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    setReplyErrorByPost((prev) => ({ ...prev, [postId]: null }));
    if (!isAuthenticated) {
      onOpenAuthModal();
      return;
    }
    const draft = (replyDrafts[postId] || '').trim();
    if (!draft || replySubmittingId === postId) return;

    setReplySubmittingId(postId);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/lounge/showcase/${encodeURIComponent(postId)}/reply`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          body: draft,
          ...buildActorPayload(),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setReplyErrorByPost((prev) => ({
          ...prev,
          [postId]: json?.error || 'Could not post feedback reply.',
        }));
        return;
      }
      if (json.post) {
        setShowcasePosts((prev) =>
          prev.map((p) => (p.id === postId ? json.post : p))
        );
      } else if (json.reply) {
        setShowcasePosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  replies: [...p.replies, json.reply],
                  odiReplied: p.odiReplied || Boolean(json.reply.isFounder),
                }
              : p
          )
        );
      }
      setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
      setExpandedPostIds((prev) => ({ ...prev, [postId]: true }));
      etagRef.current = null;
      soundManager.playTone(790, 0.05);
    } catch {
      setReplyErrorByPost((prev) => ({ ...prev, [postId]: 'Connection hiccup — please try again.' }));
    } finally {
      setReplySubmittingId(null);
    }
  };

  const renderAttachmentBlock = (att: LoungeAttachment) => {
    const AttIcon =
      att.kind === 'image' ? FileImage : att.kind === 'audio' ? FileAudio2 : FileVideo2;

    return (
      <div className="rounded-xl bg-black/50 border border-white/12 overflow-hidden">
        {att.kind === 'image' && (
          <a
            href={att.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-black/70 border-b border-white/10"
          >
            <img
              src={att.url}
              alt={att.originalName}
              loading="lazy"
              className="w-full max-h-[300px] object-contain mx-auto"
            />
          </a>
        )}

        {att.kind === 'video' && (
          <div className="bg-black border-b border-white/10">
            <video
              controls
              playsInline
              preload="metadata"
              src={att.url}
              className="w-full max-h-[320px] mx-auto"
            />
          </div>
        )}

        {att.kind === 'audio' && (
          <div className="px-3.5 pt-3 pb-2 border-b border-white/10 bg-[#070b15]">
            <audio controls preload="metadata" src={att.url} className="w-full h-9" />
          </div>
        )}

        <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex items-center gap-2 min-w-0">
            <AttIcon className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="text-white/85 truncate">{att.originalName}</span>
            <span className="text-white/40 shrink-0">({formatBytes(att.sizeBytes)})</span>
          </div>
          <a
            href={`${att.url}?download=1`}
            download={att.originalName}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-cyan-200 transition-colors shrink-0"
          >
            <Download className="w-3 h-3" />
            <span className="hidden sm:inline">Download</span>
          </a>
        </div>
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-7xl mx-auto space-y-6 sm:space-y-8 pb-6 transform-gpu overflow-x-clip">
      {/* ===================================================================== */}
      {/* 1. WARM PERSONAL WELCOME FROM ODI (FULL-WIDTH HERO)                   */}
      {/* ===================================================================== */}
      <section
        data-lounge-welcome-hero
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0e1428] via-[#070b16] to-[#120b1d] border border-amber-400/30 p-5 sm:p-7 lg:p-8 shadow-[0_0_55px_rgba(0,0,0,0.65)] w-full"
      >
        <div className="absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/75 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-amber-500/14 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 w-full flex flex-col justify-between gap-5">
          {/* Full-Width Personal Gratitude & Welcome */}
          <div className="flex flex-col justify-between gap-5 min-w-0 w-full">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-300/45 text-amber-200 text-[10.5px] font-mono font-bold tracking-wider uppercase">
                  <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  PIONEER INNER CIRCLE
                </span>
                {isAuthenticated ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-950/80 border border-emerald-400/40 text-emerald-300 text-[10.5px] font-mono font-bold tracking-wider uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {isMember ? 'PIONEER MEMBER · LIVE ACCESS' : 'SIGNED IN · LIVE LOUNGE READY'}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-400/35 text-cyan-200 text-[10.5px] font-mono font-semibold tracking-wider uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-300 animate-pulse" />
                    LIVE COMMUNITY LOUNGE
                  </span>
                )}
                {userPlanetName && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/15 text-white/80 text-[10.5px] font-mono">
                    🪐 {userPlanetName}
                  </span>
                )}
              </div>

              <div className="space-y-2.5">
                <h1 className="text-2xl sm:text-3xl lg:text-[36px] font-display font-black text-white tracking-tight leading-[1.15]">
                  {firstName ? (
                    <>
                      Welcome home,{' '}
                      <span className="bg-gradient-to-r from-amber-200 via-white to-cyan-300 bg-clip-text text-transparent">
                        {firstName}
                      </span>
                      .
                    </>
                  ) : (
                    <>
                      Welcome to the{' '}
                      <span className="bg-gradient-to-r from-amber-200 via-white to-cyan-300 bg-clip-text text-transparent">
                        Pioneer Lounge
                      </span>
                      .
                    </>
                  )}
                </h1>
                <p className="text-sm sm:text-[15.5px] font-display font-semibold text-amber-200/95 leading-snug">
                  Thank you for being a Pioneer Member &amp; supporting Äkinoya.
                </p>
                <p className="text-xs sm:text-sm text-white/75 font-sans leading-relaxed max-w-3xl">
                  Building an independent sci-fi music &amp; comic universe only happens because of people who truly care about the craft. Pull up a chair — chat live with me and fellow Pioneers, upload your own tracks or 2D visualizer tests for personal feedback, or ask any production question anytime.
                </p>
              </div>
            </div>

            {/* Warm Quick CTAs */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleJumpToChat}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-300 hover:from-amber-200 hover:to-yellow-200 text-black text-xs font-mono font-extrabold tracking-wide shadow-[0_0_22px_rgba(245,158,11,0.28)] transition-all cursor-pointer"
              >
                <MessagesSquare className="w-4 h-4 shrink-0" />
                <span>Say Hello in Chat</span>
              </button>
              <button
                type="button"
                onClick={() => openComposer('question')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 text-sky-100 text-xs font-mono font-bold tracking-wide transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>Ask Production Q&amp;A</span>
              </button>
              <button
                type="button"
                onClick={() => openComposer('feedback')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-purple-100 text-xs font-mono font-bold tracking-wide transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" />
                <span>Upload Work</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playTone(620, 0.05);
                  onNavigateToVault(VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW);
                }}
                className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white/85 text-xs font-mono font-bold transition-colors cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>2D Production Workflow Dossier</span>
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black text-xs font-mono font-extrabold transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>Sign In</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 2. HEART OF THE LOUNGE: LIVE CHAT + UPLOADS & PRODUCTION Q&A WALL     */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.22fr)] gap-5 lg:gap-6 items-stretch">
        {/* ─────────────────────── LEFT: LIVE PIONEER CHAT ─────────────────── */}
        <section
          data-lounge-chat-panel
          className="rounded-3xl bg-[#070b15] border border-cyan-500/25 overflow-hidden flex flex-col lg:h-[900px] shadow-[0_0_40px_rgba(0,0,0,0.55)] min-w-0"
        >
          {/* Chat Header */}
          <div className="px-4 sm:px-5 py-4 bg-[#0a1020] border-b border-white/10 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0">
                  <MessagesSquare className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h2 className="text-sm sm:text-base font-display font-extrabold text-white whitespace-nowrap">
                      Live Pioneer Chat
                    </h2>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-[9.5px] font-mono font-bold uppercase shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      LIVE
                    </span>
                  </div>
                  <p className="text-[11px] text-white/55 font-sans truncate">
                    {activeChannelMeta.description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => fetchLoungeState({ force: true, manualSpinner: true })}
                title="Refresh live messages"
                className="p-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-white/60 hover:text-cyan-200 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-cyan-300' : ''}`} />
              </button>
            </div>

            {/* Channel Tabs: #lounge, #visualizers-2d, #feedback, #news (Pioneer Members Only) */}
            <div
              className="flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Pioneer Lounge live chat channels"
            >
              {LOUNGE_CHAT_CHANNELS.map((ch) => {
                const isNews = ch.id === 'news';
                const isLockedNews = Boolean(ch.memberOnly && !hasMemberAccess);
                const isActive = activeChannel === ch.id && !isLockedNews;
                const count = channelCounts[ch.id] || 0;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-disabled={isLockedNews}
                    data-chat-channel={ch.id}
                    data-channel-locked={isLockedNews ? 'true' : 'false'}
                    onClick={() => {
                      soundManager.playTone(580, 0.04);
                      if (isLockedNews) {
                        onOpenUpgradeModal(
                          'Weekly #news workflow drops are exclusive to active Pioneer Members. Join Äkinoya to unlock #news and Live Pioneer Chat.'
                        );
                        return;
                      }
                      setActiveChannel(ch.id);
                      setChatError(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-mono font-bold transition-colors cursor-pointer min-h-[36px] ${
                      isLockedNews
                        ? 'bg-indigo-950/35 border-indigo-400/25 text-indigo-200/60 hover:text-indigo-100 hover:border-indigo-400/45'
                        : isActive
                        ? isNews
                          ? 'bg-indigo-500/25 border-indigo-400/60 text-indigo-100'
                          : 'bg-cyan-500/18 border-cyan-400/55 text-cyan-100'
                        : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:border-white/20'
                    }`}
                  >
                    {isLockedNews ? (
                      <Lock className="w-3 h-3 text-amber-300/85 shrink-0" />
                    ) : isNews ? (
                      <Newspaper className="w-3 h-3 text-indigo-300 shrink-0" />
                    ) : (
                      <Hash className="w-3 h-3 opacity-70 shrink-0" />
                    )}
                    <span>{ch.label}</span>
                    {!isLockedNews && count > 0 && (
                      <span
                        className={`text-[9.5px] px-1.5 py-0.2 rounded-full ${
                          isActive
                            ? isNews
                              ? 'bg-indigo-400/30 text-indigo-100'
                              : 'bg-cyan-400/25 text-cyan-100'
                            : 'bg-white/10 text-white/50'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                    {isLockedNews && (
                      <span className="text-[8.5px] uppercase tracking-wider px-1.5 py-0.2 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200">
                        VIP
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat Feed (Blurred & Locked for Non-Members behind Glassmorphic Unlock Card) */}
          <div className="relative flex-1 min-h-[380px] max-h-[460px] lg:min-h-0 lg:max-h-none bg-[#050811] overflow-hidden">
            <div
              ref={chatScrollRef}
              aria-hidden={!hasMemberAccess}
              data-chat-feed
              className={`h-full p-4 sm:p-5 space-y-3.5 lounge-internal-scroll scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent ${
                hasMemberAccess
                  ? 'overflow-y-auto overscroll-contain'
                  : 'overflow-hidden blur-[6px] select-none pointer-events-none'
              }`}
            >
              {isInitialLoading && visibleMessages.length === 0 ? (
                <div className="h-full flex items-center justify-center py-12 text-xs font-mono text-white/45">
                  Connecting to Pioneer Lounge chat...
                </div>
              ) : visibleMessages.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center space-y-1.5">
                  <p className="text-xs font-mono text-white/65">
                    No messages in #{activeChannelMeta.label} yet.
                  </p>
                  <p className="text-[11.5px] text-white/45 font-sans">
                    Break the ice and say hello to Odi &amp; fellow Pioneers!
                  </p>
                </div>
              ) : (
                visibleMessages.map((msg) => {
                  // Structured Weekly Drop Card for #news
                  if (msg.channel === 'news' && msg.newsTitle) {
                    const isBookmarked = Boolean(bookmarkedNewsIds[msg.id]);
                    const isReacted = Boolean(reactedNewsIds[msg.id]);
                    return (
                      <article
                        key={msg.id}
                        data-news-drop={msg.id}
                        className="rounded-2xl p-4 border bg-gradient-to-br from-indigo-950/45 via-[#0a0f1f] to-[#070b15] border-indigo-400/35 space-y-3 shadow-[0_0_24px_rgba(99,102,241,0.08)]"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/45 text-indigo-200 flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs sm:text-[13px] font-display font-bold text-white">
                                {msg.authorName}
                              </span>
                              <span
                                className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                                  msg.roleBadge
                                )}`}
                              >
                                {msg.roleBadge}
                              </span>
                              {msg.newsCategoryTag && (
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/12 border border-cyan-400/30 text-cyan-200">
                                  {msg.newsCategoryTag}
                                </span>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-white/45 shrink-0">
                            {formatRelativeTime(msg.createdAt)}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="text-sm font-display font-extrabold text-white leading-snug">
                            {msg.newsTitle}
                          </h3>
                          <p className="text-xs text-slate-300 font-sans leading-relaxed">
                            {msg.body}
                          </p>
                        </div>

                        {msg.newsHighlights && msg.newsHighlights.length > 0 && (
                          <ul className="space-y-1.5 rounded-xl bg-black/35 border border-white/10 p-3">
                            {msg.newsHighlights.map((item, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2 text-[11.5px] text-slate-200/90 font-sans leading-relaxed"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => toggleNewsReaction(msg.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                                isReacted
                                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                  : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white/65 hover:text-white'
                              }`}
                            >
                              <Heart className={`w-3 h-3 ${isReacted ? 'fill-rose-400 text-rose-400' : ''}`} />
                              <span>{isReacted ? 'Useful' : 'React'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleNewsBookmark(msg.id)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                                isBookmarked
                                  ? 'bg-amber-400/20 border-amber-300/50 text-amber-200'
                                  : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white/65 hover:text-white'
                              }`}
                            >
                              <Bookmark className={`w-3 h-3 ${isBookmarked ? 'fill-amber-300 text-amber-300' : ''}`} />
                              <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                            </button>
                          </div>

                          {msg.relatedVaultFolder && (
                            <button
                              type="button"
                              onClick={() => onNavigateToVault(msg.relatedVaultFolder)}
                              className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer"
                            >
                              <span>Open Vault Folder</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  }

                  const displayBody = stripUrlsFromChatText(msg.body, msg.safeLinks);
                  return (
                    <article
                      key={msg.id}
                      className={`rounded-2xl p-3.5 border transition-colors ${
                        msg.isFounder
                          ? 'bg-gradient-to-br from-amber-950/30 via-[#0b0e18] to-[#080b14] border-amber-400/30'
                          : 'bg-white/[0.025] border-white/10'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`w-8 h-8 rounded-lg flex items-center justify-center font-display font-extrabold text-[11px] shrink-0 mt-0.5 ${
                            msg.isFounder
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-black'
                              : 'bg-cyan-500/15 border border-cyan-400/30 text-cyan-200'
                          }`}
                        >
                          {getInitials(msg.authorName)}
                        </span>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-xs sm:text-[13px] font-display font-bold text-white truncate max-w-[180px]">
                              {msg.authorName}
                            </span>
                            <span
                              className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                                msg.roleBadge
                              )}`}
                            >
                              {msg.roleBadge}
                            </span>
                            {msg.planetTag && (
                              <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-white/65">
                                🪐 {msg.planetTag}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-white/40 ml-auto">
                              {formatRelativeTime(msg.createdAt)}
                            </span>
                          </div>
                          {displayBody && (
                            <p className="text-xs sm:text-[13px] text-white/82 font-sans leading-relaxed whitespace-pre-wrap break-words">
                              {displayBody}
                            </p>
                          )}
                          {msg.safeLinks && msg.safeLinks.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-0.5">
                              {msg.safeLinks.map((link) => (
                                <a
                                  key={link.url}
                                  href={link.url}
                                  target="_blank"
                                  rel="noopener noreferrer nofollow"
                                  data-safe-link-chip
                                  className="group/chip inline-flex items-center gap-2 max-w-full rounded-xl bg-emerald-950/35 hover:bg-emerald-950/55 border border-emerald-400/35 hover:border-emerald-300/60 px-3 py-2 transition-colors"
                                >
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[9px] font-mono font-extrabold uppercase tracking-wider shrink-0">
                                    <ShieldCheck className="w-3 h-3 shrink-0" />
                                    <span>VERIFIED SAFE LINK</span>
                                  </span>
                                  <span className="text-xs font-mono text-white/85 group-hover/chip:text-cyan-200 truncate">
                                    {link.label} · {link.domain}
                                  </span>
                                  <ExternalLink className="w-3 h-3 text-white/45 group-hover/chip:text-cyan-300 shrink-0" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Centered Äkinoya Glassmorphic Unlock Card for Non-Members */}
            {!hasMemberAccess && (
              <div
                data-chat-blur-gate
                className="absolute inset-0 z-20 flex items-center justify-center p-4 sm:p-5 bg-[#050811]/55 backdrop-blur-sm"
              >
                <div className="w-full max-w-sm rounded-2xl bg-[#0a1020]/90 border border-cyan-400/35 p-5 sm:p-6 text-center space-y-4 shadow-[0_0_45px_rgba(0,242,254,0.16)] backdrop-blur-xl">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400/20 via-cyan-400/15 to-purple-500/20 border border-amber-300/45 flex items-center justify-center mx-auto text-amber-300">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-amber-300">
                      Pioneer Members Only
                    </div>
                    <h3 className="text-base font-display font-extrabold text-white leading-snug">
                      Unlock Live Pioneer Chat &amp; Weekly #news Drops
                    </h3>
                    <p className="text-xs text-slate-300 font-sans leading-relaxed">
                      Join Äkinoya to unlock Live Pioneer Chat &amp; weekly #news workflow drops, direct feedback with Odi, and verified safe link sharing.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      data-chat-become-pioneer
                      onClick={() =>
                        onOpenUpgradeModal(
                          'Become a Pioneer Member to unlock Live Pioneer Chat and weekly #news workflow drops.'
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-300 hover:brightness-105 text-black text-xs font-mono font-black tracking-wide transition-all cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.28)]"
                    >
                      <Crown className="w-3.5 h-3.5 fill-black shrink-0" />
                      <span>Become a Pioneer</span>
                    </button>
                    {!isAuthenticated && (
                      <button
                        type="button"
                        data-chat-signin
                        onClick={onOpenAuthModal}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-mono font-bold transition-colors cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5 shrink-0" />
                        <span>Sign In</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chat Composer (Disabled/Hidden for Non-Members; Link-Only + Auto Safe-Link Scan for Members) */}
          <div className="p-3.5 sm:p-4 bg-[#0a1020] border-t border-white/10 shrink-0">
            {!hasMemberAccess ? (
              <div
                data-chat-composer-locked
                className="rounded-xl bg-white/[0.025] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <span className="inline-flex items-center gap-2 text-slate-400 font-sans min-w-0">
                  <Lock className="w-3.5 h-3.5 text-amber-300/80 shrink-0" />
                  <span className="truncate">
                    Pioneer Membership required to read &amp; post in Live Pioneer Chat
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenUpgradeModal(
                      'Join Äkinoya to unlock Live Pioneer Chat and weekly #news workflow drops.'
                    )
                  }
                  className="text-amber-300 hover:text-amber-200 font-mono font-bold shrink-0 cursor-pointer"
                >
                  Unlock →
                </button>
              </div>
            ) : activeChannel === 'news' && !isFounderUser ? (
              <div className="rounded-xl bg-indigo-950/35 border border-indigo-400/25 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-2 text-indigo-100/85 font-sans">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                  <span>
                    Curated weekly drops from Äkinoya Workflow Agent &amp; Odi Selis — bookmark drops above or discuss them in #visualizers-2d.
                  </span>
                </span>
              </div>
            ) : (
              <form onSubmit={handleSendChat} className="space-y-2">
                <div className="flex items-center justify-between gap-2 px-1 text-[10.5px] font-mono text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Links only · Auto HTTPS security scan active (no file uploads in chat)</span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={chatInputRef}
                    type="text"
                    value={chatInput}
                    onChange={(e) => {
                      setChatInput(e.target.value);
                      if (chatError) setChatError(null);
                    }}
                    maxLength={800}
                    placeholder={activeChannelMeta.placeholder}
                    data-chat-input
                    className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400/60 outline-none text-xs sm:text-sm text-white placeholder:text-white/35"
                  />
                  <button
                    type="submit"
                    disabled={chatSending || chatScanning || !chatInput.trim()}
                    data-chat-send
                    className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:bg-white/10 disabled:text-white/35 text-black text-xs font-mono font-extrabold transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                  >
                    {chatScanning ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Scanning link...</span>
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{chatSending ? 'Sending...' : 'Send'}</span>
                      </>
                    )}
                  </button>
                </div>
                {chatError && (
                  <div
                    role="alert"
                    data-chat-scan-warning
                    className="rounded-xl bg-amber-950/60 border border-amber-400/45 px-3 py-2 flex items-start gap-2 text-[11.5px] font-sans text-amber-200"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                    <span>{chatError}</span>
                  </div>
                )}
              </form>
            )}
          </div>
        </section>

        {/* ────────── RIGHT: MEMBER FILE UPLOADS, WORK FEEDBACK & Q&A ──────── */}
        <section
          ref={showcaseSectionRef}
          data-lounge-qa-panel
          className="rounded-3xl bg-[#070b15] border border-purple-400/25 overflow-hidden flex flex-col lg:h-[900px] shadow-[0_0_40px_rgba(0,0,0,0.55)] min-w-0"
        >
          {/* Pinned Compact Header + Action Buttons + 2-Row Filter Bar */}
          <div className="px-4 sm:px-5 pt-4 pb-3.5 bg-[#0a1020] border-b border-white/10 shrink-0 space-y-3">
          {/* Compact Single-Row Header + Actions */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-purple-500/15 border border-purple-400/35 flex items-center justify-center text-purple-200 shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h2 className="text-sm sm:text-base font-display font-extrabold text-white leading-snug truncate">
                  Work Feedback &amp; Production Q&amp;A
                </h2>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isShareOpen && composerMode === 'feedback') {
                      setIsShareOpen(false);
                    } else {
                      openComposer('feedback');
                    }
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-xl text-[11px] font-mono font-extrabold transition-all cursor-pointer ${
                    isShareOpen && composerMode === 'feedback'
                      ? 'bg-white/12 border border-white/25 text-white'
                      : 'bg-gradient-to-r from-purple-400 via-fuchsia-400 to-cyan-300 hover:brightness-110 text-black shadow-[0_0_16px_rgba(168,85,247,0.24)]'
                  }`}
                >
                  {isShareOpen && composerMode === 'feedback' ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isShareOpen && composerMode === 'feedback' ? 'Close' : 'Share Work'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (isShareOpen && composerMode === 'question') {
                      setIsShareOpen(false);
                    } else {
                      openComposer('question');
                    }
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-xl text-[11px] font-mono font-extrabold transition-all cursor-pointer border ${
                    isShareOpen && composerMode === 'question'
                      ? 'bg-sky-400/20 border-sky-300/60 text-sky-100'
                      : 'bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/45 text-sky-100'
                  }`}
                >
                  {isShareOpen && composerMode === 'question' ? (
                    <X className="w-3.5 h-3.5" />
                  ) : (
                    <HelpCircle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isShareOpen && composerMode === 'question' ? 'Close' : 'Ask Question'}
                  </span>
                </button>
              </div>
            </div>

            <p className="text-[11.5px] text-white/60 font-sans leading-snug">
              Share drafts or ask Odi — top studio answers fold into the{' '}
              <button
                type="button"
                onClick={() => onNavigateToVault(VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW)}
                className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
              >
                2D Production Workflow Dossier
              </button>
              .
            </p>
          </div>

          {workSuccess && (
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-400/40 px-4 py-3 text-xs font-sans text-emerald-200 flex items-center justify-between gap-2">
              <span>{workSuccess}</span>
              <button
                type="button"
                onClick={() => setWorkSuccess(null)}
                className="text-emerald-300/70 hover:text-emerald-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Collapsible Inline Upload / Production Q&A Composer */}
          {isShareOpen && (
            <div className="rounded-2xl bg-[#0b1020] border border-cyan-400/35 p-4 sm:p-5 space-y-4 lg:max-h-[420px] lg:overflow-y-auto lounge-internal-scroll scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {/* Mode Switch Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-xl bg-black/50 border border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setComposerMode('feedback');
                    setWorkError(null);
                  }}
                  className={`flex items-center justify-center gap-2 min-h-[38px] px-3 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                    composerMode === 'feedback'
                      ? 'bg-purple-500/25 border border-purple-400/50 text-purple-100'
                      : 'text-white/55 hover:text-white border border-transparent'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Share Work for Feedback</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setComposerMode('question');
                    setWorkCategory('Visualizer 2D');
                    setWorkError(null);
                  }}
                  className={`flex items-center justify-center gap-2 min-h-[38px] px-3 py-2 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                    composerMode === 'question'
                      ? 'bg-sky-500/25 border border-sky-400/50 text-sky-100'
                      : 'text-white/55 hover:text-white border border-transparent'
                  }`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Ask a Production Question</span>
                </button>
              </div>

              {!isAuthenticated ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-mono font-bold text-white">
                      Sign in with your account to upload files or ask Odi a question
                    </div>
                    <p className="text-xs text-white/60 font-sans">
                      Once signed in, you can attach images, audio, or short clips and get personal studio replies from Odi &amp; fellow Pioneers.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAuthModal}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-black text-xs font-mono font-extrabold cursor-pointer shrink-0"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handlePublishWork} className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-white/65 block">
                      Topic / Category
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SHOWCASE_CATEGORIES.map((cat) => {
                        const CatIcon = CATEGORY_META[cat].icon;
                        const selected = workCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setWorkCategory(cat)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                              selected
                                ? CATEGORY_META[cat].pill
                                : 'bg-black/40 border-white/10 text-white/55 hover:text-white'
                            }`}
                          >
                            <CatIcon className="w-3 h-3" />
                            <span>{cat}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-mono text-white/65 uppercase">
                      {composerMode === 'question' ? 'Question Headline *' : 'Work Title *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={workTitle}
                      onChange={(e) => setWorkTitle(e.target.value)}
                      placeholder={
                        composerMode === 'question'
                          ? 'e.g. How to lock 2D linework when building a seamless chorus visualizer loop?'
                          : "e.g. Don't Need — 2D Visualizer Test Frame / Late-Night Remix"
                      }
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400/60 outline-none text-xs sm:text-sm text-white placeholder:text-white/35"
                    />
                  </div>

                  {/* Direct File Upload + Optional External Link */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10.5px] font-mono text-cyan-200/90 uppercase flex items-center gap-1.5">
                        <Paperclip className="w-3 h-3" />
                        <span>Direct File Upload (max {LOUNGE_MAX_UPLOAD_MB} MB)</span>
                      </label>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={LOUNGE_UPLOAD_ACCEPT}
                        onChange={handleFileSelected}
                        className="hidden"
                        aria-label="Upload image, audio, or short video file"
                      />

                      {uploadedAttachment ? (
                        <div className="rounded-xl bg-emerald-950/35 border border-emerald-400/40 p-2.5 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {uploadedAttachment.kind === 'image' ? (
                              <img
                                src={uploadedAttachment.url}
                                alt={uploadedAttachment.originalName}
                                className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
                              />
                            ) : (
                              <span className="w-9 h-9 rounded-lg bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-200 shrink-0">
                                {uploadedAttachment.kind === 'audio' ? (
                                  <FileAudio2 className="w-4 h-4" />
                                ) : (
                                  <FileVideo2 className="w-4 h-4" />
                                )}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="text-xs font-mono text-emerald-100 truncate">
                                {uploadedAttachment.originalName}
                              </div>
                              <div className="text-[10px] font-mono text-emerald-300/75">
                                Uploaded · {formatBytes(uploadedAttachment.sizeBytes)}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setUploadedAttachment(null)}
                            className="p-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.15] text-white/70 hover:text-white cursor-pointer shrink-0"
                            title="Remove uploaded file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isUploadingFile}
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-black/55 hover:bg-cyan-950/35 border border-dashed border-cyan-400/45 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-60"
                        >
                          <span className="flex items-center gap-2 min-w-0 text-xs font-mono text-cyan-100">
                            {isUploadingFile ? (
                              <Loader2 className="w-4 h-4 animate-spin text-cyan-300 shrink-0" />
                            ) : (
                              <Upload className="w-4 h-4 text-cyan-300 shrink-0" />
                            )}
                            <span className="truncate">
                              {isUploadingFile
                                ? 'Uploading securely...'
                                : 'Choose PNG, JPG, WebP, MP3, WAV or MP4'}
                            </span>
                          </span>
                          <span className="text-[10px] font-mono text-white/45 shrink-0">
                            Browse
                          </span>
                        </button>
                      )}

                      {uploadError && (
                        <p className="text-[11px] font-mono text-amber-300">{uploadError}</p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10.5px] font-mono text-white/60 uppercase">
                        Or External Link (SoundCloud, Drive, YouTube)
                      </label>
                      <div className="relative">
                        <Link2 className="w-3.5 h-3.5 text-white/35 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="url"
                          value={workUrl}
                          onChange={(e) => setWorkUrl(e.target.value)}
                          placeholder="https://drive.google.com/... or soundcloud.com/..."
                          className="w-full min-h-[44px] pl-9 pr-3.5 rounded-xl bg-black/60 border border-white/15 focus:border-purple-400/60 outline-none text-xs sm:text-sm text-white placeholder:text-white/35"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-mono text-white/60 uppercase">
                      {composerMode === 'question'
                        ? 'Your Setup & Context (Tools, BPM, Aspect Ratio, What You Tried)'
                        : 'Short Pitch / Creative Context'}
                    </label>
                    <textarea
                      rows={2}
                      maxLength={700}
                      value={workPitch}
                      onChange={(e) => setWorkPitch(e.target.value)}
                      placeholder={
                        composerMode === 'question'
                          ? 'Share your current workflow steps (e.g. 2D keyframe in Procreate/Photoshop -> Higgsfield motion -> export specs)...'
                          : 'Tell us the vibe, BPM, 2D tools used, or story behind your upload...'
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400/60 outline-none text-xs sm:text-sm text-white placeholder:text-white/35 resize-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10.5px] font-mono text-amber-300/90 uppercase">
                      {composerMode === 'question'
                        ? 'Your Specific Production Question for Odi *'
                        : 'What feedback would help you most? *'}
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={450}
                      value={workQuestion}
                      onChange={(e) => setWorkQuestion(e.target.value)}
                      placeholder={
                        composerMode === 'question'
                          ? 'e.g. Which motion strength & camera setting keeps my 2D outlines clean without warping?'
                          : 'e.g. How does the pacing & color palette feel for a 9:16 visualizer loop?'
                      }
                      className="w-full min-h-[42px] px-3.5 rounded-xl bg-black/60 border border-amber-400/25 focus:border-amber-400/60 outline-none text-xs sm:text-sm text-white placeholder:text-white/35"
                    />
                  </div>

                  {workError && <p className="text-xs font-mono text-amber-300">{workError}</p>}

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsShareOpen(false)}
                      className="min-h-[42px] px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-mono text-white/70 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={workSubmitting || isUploadingFile}
                      className="inline-flex items-center gap-2 min-h-[42px] px-5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-black text-xs font-mono font-extrabold cursor-pointer transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>
                        {workSubmitting
                          ? 'Publishing...'
                          : composerMode === 'question'
                          ? 'Post Production Question'
                          : 'Publish to Feedback Wall'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Streamlined 2-Row Filter & Search Bar */}
          <div data-lounge-filter-bar className="pt-1">
            {/* Row 1: Primary Segmented Category Tabs (3 Tabs Only, Zero-Count Hygiene) */}
            <div
              role="tablist"
              aria-label="Filter wall by post type"
              className="flex flex-wrap items-center gap-2"
            >
              {(
                [
                  { id: 'all', label: 'All', count: showcasePosts.length },
                  {
                    id: 'question',
                    label: 'Production Q&A',
                    count: showcasePosts.filter((p) => p.postType === 'question').length,
                  },
                  {
                    id: 'feedback',
                    label: 'Work Feedback',
                    count: showcasePosts.filter((p) => p.postType === 'feedback').length,
                  },
                ] as const
              ).map((tab) => {
                const active = wallTypeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-wall-tab={tab.id}
                    onClick={() => setWallTypeFilter(tab.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-400 text-black border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:text-white hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count > 0 && (
                      <span
                        data-tab-count={tab.id}
                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md ${
                          active ? 'bg-black/15 text-black/80' : 'bg-white/[0.06] text-slate-400'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Row 2: Unified Search Input + Compact Inline Dropdowns */}
            <div className="flex flex-wrap items-center gap-2.5 mt-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={wallSearch}
                  onChange={(e) => setWallSearch(e.target.value)}
                  placeholder="Search posts, creators, or topics..."
                  aria-label="Search posts, creators, or topics"
                  data-wall-search
                  className="w-full h-[38px] bg-white/[0.03] border border-white/10 focus:border-cyan-400/50 rounded-xl pl-10 pr-3.5 py-2 text-sm text-white placeholder:text-slate-500 outline-none transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as 'All' | ShowcaseCategoryType)}
                    aria-label="Filter by topic"
                    data-wall-topic-select
                    className="appearance-none h-[38px] bg-[#0d1424] border border-white/10 hover:border-white/20 focus:border-cyan-400/50 rounded-xl pl-3 pr-7 py-2 text-xs font-medium text-slate-200 outline-none cursor-pointer transition-colors"
                  >
                    <option value="All">Topic: All</option>
                    {SHOWCASE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as WallStatusFilter)}
                    aria-label="Filter by status"
                    data-wall-status-select
                    className="appearance-none h-[38px] bg-[#0d1424] border border-white/10 hover:border-white/20 focus:border-cyan-400/50 rounded-xl pl-3 pr-7 py-2 text-xs font-medium text-slate-200 outline-none cursor-pointer transition-colors"
                  >
                    <option value="all">Status: All</option>
                    <option value="needs-reply">Needs Reply</option>
                    <option value="odi-replied">Odi Replied</option>
                    <option value="with-media">With Link / Media</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as WallSort)}
                    aria-label="Sort posts"
                    data-wall-sort-select
                    className="appearance-none h-[38px] bg-[#0d1424] border border-white/10 hover:border-white/20 focus:border-cyan-400/50 rounded-xl pl-3 pr-7 py-2 text-xs font-medium text-slate-200 outline-none cursor-pointer transition-colors"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {hasActiveWallFilters && (
                  <button
                    type="button"
                    onClick={handleResetWallFilters}
                    data-wall-reset
                    className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors px-2 py-1 cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
          </div>

          {/* Showcase & Q&A Feed (Internal Scroll on Desktop, Natural Flow on Mobile) */}
          <div
            data-lounge-qa-feed
            className="p-4 sm:p-5 space-y-4 lg:flex-1 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain bg-[#050811] lounge-internal-scroll scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent"
          >
            {filteredShowcase.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/12 p-7 text-center space-y-2.5">
                <p className="text-xs font-mono text-white/65">
                  No matching posts on the wall yet.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {hasActiveWallFilters && (
                    <button
                      type="button"
                      onClick={handleResetWallFilters}
                      className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-slate-200 text-xs font-mono font-bold cursor-pointer transition-colors"
                    >
                      Reset filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openComposer('question')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-100 text-xs font-mono font-bold cursor-pointer"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Ask a Production Question</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openComposer('feedback')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/40 text-purple-100 text-xs font-mono font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Share Work</span>
                  </button>
                </div>
              </div>
            ) : (
              filteredShowcase.map((post) => {
                const catMeta = CATEGORY_META[post.category] || CATEGORY_META.Remix;
                const CatIcon = catMeta.icon;
                const isQuestion = post.postType === 'question';
                const isReplyTarget = activeReplyPost?.id === post.id;
                const isExpanded =
                  expandedPostIds[post.id] ?? (post.replies.length > 0 && (post.pinned || post.odiReplied));

                return (
                  <article
                    key={post.id}
                    data-qa-card={post.id}
                    data-reply-target={isReplyTarget ? 'true' : 'false'}
                    className={`rounded-2xl p-4 sm:p-5 border transition-all space-y-3.5 ${
                      isReplyTarget
                        ? 'bg-gradient-to-br from-cyan-950/20 via-[#090e1c] to-[#070a14] border-cyan-400/45 shadow-[0_0_24px_rgba(34,211,238,0.1)]'
                        : post.odiReplied
                        ? 'bg-gradient-to-br from-amber-950/22 via-[#090d19] to-[#070a14] border-amber-400/40 shadow-[0_0_24px_rgba(245,158,11,0.08)]'
                        : 'bg-[#090e1c] border-white/10 hover:border-purple-400/35'
                    }`}
                  >
                    {/* Author + Badges + ODI STUDIO FEEDBACK Highlight */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center font-display font-black text-xs shrink-0 ${
                            post.isFounder
                              ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-black'
                              : isQuestion
                              ? 'bg-sky-500/18 border border-sky-400/35 text-sky-100'
                              : 'bg-purple-500/18 border border-purple-400/35 text-purple-100'
                          }`}
                        >
                          {getInitials(post.authorName)}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs sm:text-[13px] font-display font-bold text-white truncate max-w-[180px]">
                              {post.authorName}
                            </span>
                            <span
                              className={`text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                                post.roleBadge
                              )}`}
                            >
                              {post.roleBadge}
                            </span>
                            {post.planetTag && (
                              <span className="text-[9.5px] font-mono px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-white/65">
                                🪐 {post.planetTag}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-white/40 mt-0.5">
                            {formatRelativeTime(post.createdAt)}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!post.odiReplied && !post.isFounder && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.04] border border-white/15 text-white/60 text-[9.5px] font-mono font-bold tracking-wider uppercase">
                            NO REPLY YET
                          </span>
                        )}
                        {post.odiReplied && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[9.5px] font-mono font-extrabold tracking-wider uppercase shadow-[0_0_12px_rgba(245,158,11,0.2)]">
                            <Crown className="w-3 h-3 text-amber-300 shrink-0" />
                            ODI · STUDIO FEEDBACK
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[9.5px] font-mono font-bold uppercase ${
                            isQuestion
                              ? 'bg-sky-500/15 border-sky-400/45 text-sky-200'
                              : 'bg-purple-500/15 border-purple-400/40 text-purple-200'
                          }`}
                        >
                          {isQuestion ? (
                            <HelpCircle className="w-3 h-3 shrink-0" />
                          ) : (
                            <Upload className="w-3 h-3 shrink-0" />
                          )}
                          {isQuestion ? 'PRODUCTION Q&A' : 'WORK FEEDBACK'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[9.5px] font-mono font-bold uppercase ${catMeta.pill}`}
                        >
                          <CatIcon className="w-3 h-3 shrink-0" />
                          {post.category}
                        </span>
                      </div>
                    </div>

                    {/* Title, Context, Uploaded Attachment & External Link */}
                    <div className="space-y-2.5">
                      <h3 className="text-sm sm:text-base font-display font-extrabold text-white leading-snug break-words">
                        {post.title}
                      </h3>
                      {post.pitch && (
                        <p className="text-xs sm:text-[13px] text-white/75 font-sans leading-relaxed whitespace-pre-wrap break-words">
                          {post.pitch}
                        </p>
                      )}

                      {post.attachment && renderAttachmentBlock(post.attachment)}

                      {post.mediaUrl && (
                        <LinkPreviewCard url={post.mediaUrl} preview={post.linkPreview} />
                      )}
                    </div>

                    {/* Highlighted Question / Feedback Prompt */}
                    <div
                      className={`rounded-xl px-3.5 py-2.5 space-y-0.5 border ${
                        isQuestion
                          ? 'bg-sky-950/25 border-sky-400/25'
                          : 'bg-white/[0.03] border-white/10'
                      }`}
                    >
                      <div
                        className={`text-[9.5px] font-mono font-bold uppercase tracking-wider ${
                          isQuestion ? 'text-sky-300' : 'text-cyan-300/85'
                        }`}
                      >
                        {isQuestion ? 'Production Question' : 'Looking for feedback on'}
                      </div>
                      <p className="text-xs text-white/88 font-sans leading-relaxed break-words">
                        &ldquo;{post.feedbackQuestion}&rdquo;
                      </p>
                    </div>

                    {/* Appreciation + Reply Toggle Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleLike(post.id)}
                          disabled={likingId === post.id}
                          className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-mono font-bold transition-colors cursor-pointer ${
                            post.hasLiked
                              ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                              : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/10 text-white/70 hover:text-white'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              post.hasLiked ? 'fill-rose-400 text-rose-400' : ''
                            }`}
                          />
                          <span>{post.likesCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPostIds((prev) => ({ ...prev, [post.id]: !isExpanded }))
                          }
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/10 text-xs font-mono font-bold text-white/75 hover:text-cyan-200 transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-cyan-300" />
                          <span>
                            {post.replies.length === 0
                              ? isQuestion
                                ? 'Answer Question'
                                : 'Give Feedback'
                              : `${post.replies.length} ${
                                  post.replies.length === 1 ? 'Reply' : 'Replies'
                                }`}
                          </span>
                        </button>
                      </div>

                      <button
                        type="button"
                        data-card-reply-btn={post.id}
                        onClick={() => handleSelectReplyPost(post.id)}
                        className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 rounded-xl border text-[11px] font-mono font-bold transition-colors cursor-pointer ${
                          isReplyTarget
                            ? 'bg-cyan-400/18 border-cyan-400/50 text-cyan-200'
                            : 'bg-white/[0.03] hover:bg-cyan-500/12 border-white/10 hover:border-cyan-400/40 text-purple-200 hover:text-cyan-200'
                        }`}
                      >
                        <Send className="w-3 h-3" />
                        <span>{isReplyTarget ? 'Replying' : 'Reply'}</span>
                      </button>
                    </div>

                    {/* Replies List (Inline Composer Moved to Permanently Pinned Bottom Reply Dock) */}
                    {isExpanded && post.replies.length > 0 && (
                      <div className="pt-2 space-y-2.5 border-t border-white/10">
                        {post.replies.map((rep) => (
                          <div
                            key={rep.id}
                            className={`rounded-xl p-3 border space-y-1 ${
                              rep.isFounder
                                ? 'bg-amber-950/32 border-amber-400/45 shadow-[0_0_16px_rgba(245,158,11,0.08)]'
                                : 'bg-black/40 border-white/10'
                            }`}
                          >
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                              <span className="font-bold text-white">{rep.authorName}</span>
                              <span
                                className={`text-[9px] font-bold uppercase px-2 py-0.5 rounded-full border ${getRoleBadgeStyle(
                                  rep.roleBadge
                                )}`}
                              >
                                {rep.isFounder ? 'ODI · STUDIO FEEDBACK' : rep.roleBadge}
                              </span>
                              {rep.planetTag && (
                                <span className="text-white/50">🪐 {rep.planetTag}</span>
                              )}
                              <span className="text-white/40 ml-auto">
                                {formatRelativeTime(rep.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-white/85 font-sans leading-relaxed whitespace-pre-wrap break-words">
                              {rep.body}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>

          {/* Permanently Pinned Bottom Reply Dock (Symmetrical with Live Pioneer Chat Footer) */}
          <div
            data-lounge-reply-dock
            className="shrink-0 border-t border-white/10 bg-[#080d18]/95 p-3.5 sm:p-4"
          >
            {hasMemberAccess ? (
              activeReplyPost ? (
                <form
                  onSubmit={(e) => handlePostReply(e, activeReplyPost.id)}
                  className="space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 px-0.5 text-[11px] font-mono">
                    <div className="flex items-center gap-1.5 min-w-0 text-slate-300">
                      <span className="text-cyan-400 font-bold shrink-0">Replying to</span>
                      <span className="text-white font-bold shrink-0">{activeReplyPost.authorName}</span>
                      <span className="text-white/35 shrink-0">·</span>
                      <span className="truncate text-slate-400">&ldquo;{activeReplyPost.title}&rdquo;</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {filteredShowcase.length > 1 && (
                        <div className="relative">
                          <select
                            value={activeReplyPost.id}
                            onChange={(e) => handleSelectReplyPost(e.target.value)}
                            aria-label="Switch thread to reply to"
                            data-reply-thread-select
                            className="appearance-none bg-[#0d1424] border border-white/10 hover:border-white/25 rounded-lg pl-2 pr-6 py-1 text-[10px] font-mono text-slate-200 outline-none cursor-pointer max-w-[130px] truncate"
                          >
                            {filteredShowcase.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.authorName} — {p.title.slice(0, 28)}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-3 h-3 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      )}
                      {activeReplyPostId && (
                        <button
                          type="button"
                          onClick={() => setActiveReplyPostId(null)}
                          title="Reset target thread"
                          aria-label="Reset target thread"
                          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={replyInputRef}
                      type="text"
                      maxLength={800}
                      value={replyDrafts[activeReplyPost.id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({
                          ...prev,
                          [activeReplyPost.id]: e.target.value,
                        }))
                      }
                      placeholder={`Write a studio reply to ${activeReplyPost.authorName}...`}
                      data-pinned-reply-input
                      className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-black/60 border border-white/15 focus:border-cyan-400/60 outline-none text-xs sm:text-sm text-white placeholder:text-white/35"
                    />
                    <button
                      type="submit"
                      disabled={
                        replySubmittingId === activeReplyPost.id ||
                        !(replyDrafts[activeReplyPost.id] || '').trim()
                      }
                      data-pinned-reply-send
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:bg-white/10 disabled:text-white/35 text-black text-xs font-mono font-extrabold transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Send Reply</span>
                    </button>
                  </div>

                  {replyErrorByPost[activeReplyPost.id] && (
                    <p className="text-[11px] font-mono text-amber-300 px-1">
                      {replyErrorByPost[activeReplyPost.id]}
                    </p>
                  )}
                </form>
              ) : (
                <div className="rounded-xl bg-white/[0.025] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-slate-400 font-sans">
                  <span>Select a thread above or start a new Q&amp;A / feedback post.</span>
                </div>
              )
            ) : (
              <div
                data-lounge-qa-footer-locked
                className="rounded-xl bg-white/[0.025] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <span className="inline-flex items-center gap-2 text-slate-400 font-sans min-w-0">
                  <Lock className="w-3.5 h-3.5 text-amber-300/80 shrink-0" />
                  <span className="truncate">
                    Sign in as a Pioneer Member to ask questions, share work, or reply
                  </span>
                </span>
                {!isAuthenticated ? (
                  <button
                    type="button"
                    data-qa-footer-signin
                    onClick={onOpenAuthModal}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 border border-cyan-400/40 text-cyan-200 font-mono font-bold shrink-0 cursor-pointer transition-colors"
                  >
                    <LogIn className="w-3 h-3" />
                    <span>Sign In</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    data-qa-footer-unlock
                    onClick={() =>
                      onOpenUpgradeModal(
                        'Become a Pioneer Member to ask questions, share work, or reply on threads.'
                      )
                    }
                    className="text-amber-300 hover:text-amber-200 font-mono font-bold shrink-0 cursor-pointer"
                  >
                    Become a Pioneer →
                  </button>
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* ===================================================================== */}
      {/* 3. COMPACT BOTTOM STRIP: UPCOMING DROPS & QUICK VAULT ACCESS          */}
      {/* ===================================================================== */}
      <section className="rounded-2xl bg-[#060a14] border border-white/10 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-amber-400/12 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
              <CalendarClock className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-display font-bold text-white">
                Upcoming Drops &amp; Quick Vault Access
              </h2>
              <p className="text-[11px] text-white/50 font-sans">
                4-week launch cadence starting January 9, 2027 — plus my continuously updated 2D Production Workflow Dossier inside Folder 01.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                soundManager.playTone(620, 0.05);
                onNavigateToVault(VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW);
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-amber-400/12 hover:bg-amber-400/22 border border-amber-400/35 text-amber-100 text-[11px] font-mono font-bold transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-amber-300" />
              <span>2D Production Workflow Dossier</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundManager.playTone(620, 0.05);
                onNavigateToVault('root');
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-cyan-500/12 hover:bg-cyan-500/22 border border-cyan-400/35 text-cyan-100 text-[11px] font-mono font-bold transition-colors cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5 text-cyan-300" />
              <span>Open Drive Asset Vault</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Compact 4-Week Roadmap Strip */}
        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {DROP_SCHEDULE.map((drop) => {
            const Icon = ROADMAP_ICONS[drop.kind];
            const live = isDropLive(drop, now);
            return (
              <li key={drop.id}>
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playTone(620, 0.04);
                    onNavigateToVault(drop.vaultFolderId);
                  }}
                  className="w-full text-left rounded-xl bg-white/[0.025] hover:bg-white/[0.05] border border-white/10 hover:border-cyan-400/35 p-3 transition-colors cursor-pointer flex items-start gap-2.5"
                >
                  <span className="w-7 h-7 rounded-lg bg-cyan-950/80 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0 mt-0.5">
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[9.5px] font-mono font-extrabold text-amber-200">
                        {drop.weekBadge}
                      </span>
                      {live && (
                        <span className="text-[9px] font-mono font-bold text-emerald-300">LIVE</span>
                      )}
                    </div>
                    <div className="text-xs font-display font-bold text-white leading-snug">
                      {drop.title}
                    </div>
                    <div className="text-[10.5px] text-white/50 font-sans leading-snug">
                      {drop.shortDetail}
                    </div>
                  </div>
                </button>
              </li>
            );
          })}
        </ol>

        {/* Quiet Hub Cross-Links */}
        {(onNavigateToGovernance || onNavigateToPlanets) && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/8 text-[11px] font-mono text-white/45">
            <span>Explore more of the Community Hub:</span>
            <div className="flex flex-wrap items-center gap-3">
              {onNavigateToGovernance && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playTone(600, 0.04);
                    onNavigateToGovernance();
                  }}
                  className="inline-flex items-center gap-1 text-amber-200/80 hover:text-amber-200 transition-colors cursor-pointer"
                >
                  <Vote className="w-3 h-3" />
                  <span>Lore &amp; Governance</span>
                </button>
              )}
              {onNavigateToPlanets && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playTone(600, 0.04);
                    onNavigateToPlanets();
                  }}
                  className="inline-flex items-center gap-1 text-cyan-200/80 hover:text-cyan-200 transition-colors cursor-pointer"
                >
                  <Globe2 className="w-3 h-3" />
                  <span>Nomadic Planets</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default PioneerLounge;
