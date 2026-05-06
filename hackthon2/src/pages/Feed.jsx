import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { Search, Flame, Filter } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'

const PostCard = ({ post, onEngage }) => {
  return (
    <div className="bg-surface-2 border border-border p-5 rounded-2xl space-y-4 hover:border-primary/50 transition duration-300">
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-surface overflow-hidden">
            <img src={post.users?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.users?.username}`} alt="avatar" />
          </div>
          <div>
            <div className="font-bold text-text-main flex items-center gap-2">
              {post.users?.username}
              {post.is_trending && <span className="text-xs bg-trending/20 text-trending px-2 py-0.5 rounded-full flex items-center gap-1"><Flame className="w-3 h-3" /> Trending</span>}
            </div>
            <div className="text-xs text-text-muted">
              {new Date(post.created_at).toLocaleDateString()} · {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </div>
          </div>
        </div>
      </div>

      <Link to={`/post/${post.id}`} className="block group">
        <p className="text-text-main whitespace-pre-wrap group-hover:text-text-main/80 transition">{post.content}</p>
        {post.media_url && (
          <div className="rounded-2xl overflow-hidden border border-border mt-4">
            {post.media_url.match(/\.(mp4|webm|ogg|mov)(\?|$)/i) ? (
              <video src={post.media_url} controls className="w-full max-h-96" />
            ) : (
              <img src={post.media_url} alt="Post media" className="w-full h-auto object-cover max-h-96" />
            )}
          </div>
        )}
      </Link>

      <div className="flex items-center gap-6 text-sm text-text-muted pt-2 border-t border-border/50">
        <button
          onClick={() => onEngage(post.id, 'like')}
          className="flex items-center gap-1.5 hover:text-primary cursor-pointer transition"
        >
          ♡ {post.likes_count || 0}
        </button>
        <Link
          to={`/post/${post.id}`}
          className="flex items-center gap-1.5 hover:text-primary cursor-pointer transition"
        >
          💬 {post.comments_count || 0}
        </Link>
        <button
          onClick={() => onEngage(post.id, 'share')}
          className="flex items-center gap-1.5 hover:text-primary cursor-pointer transition"
        >
          ↗ {post.shares_count || 0}
        </button>
        <button
          onClick={() => onEngage(post.id, 'save')}
          className="flex items-center gap-1.5 hover:text-primary cursor-pointer transition"
        >
          🔖 {post.saves_count || 0}
        </button>
      </div>

      <div className="bg-surface border border-border rounded-xl p-3 flex items-center justify-between group cursor-pointer">
        <div className="flex items-center gap-3 w-full">
          <span className="text-xs font-bold text-text-muted">FAIRSCORE</span>
          <div className="flex-1 h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent shadow-[0_0_10px_rgba(0,229,190,0.5)] transition-all duration-1000"
              style={{ width: `${Math.min(100, Math.max(0, post.fair_score))}%` }}
            ></div>
          </div>
          <span className="font-mono font-bold text-accent">{Number(post.fair_score).toFixed(1)}</span>
        </div>
      </div>
    </div>
  )
}

const FeedSkeleton = () => (
  <div className="space-y-6">
    {[1, 2, 3].map((i) => (
      <div key={i} className="bg-surface-2 border border-border p-5 rounded-2xl space-y-4 animate-pulse">
        <div className="flex gap-3 items-center">
          <div className="w-10 h-10 rounded-full bg-surface"></div>
          <div className="space-y-2">
            <div className="h-4 w-32 bg-surface rounded"></div>
            <div className="h-3 w-20 bg-surface rounded"></div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="h-4 w-full bg-surface rounded"></div>
          <div className="h-4 w-5/6 bg-surface rounded"></div>
        </div>
        <div className="h-10 w-full bg-surface rounded-xl"></div>
      </div>
    ))}
  </div>
)

export default function Feed() {
  const { user } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    fetchPosts()
  }, [filter])

  const fetchPosts = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('posts')
        .select('*, users(username, avatar_url)')
        .order('created_at', { ascending: false })

      if (error) throw error

      const rawPosts = data || []
      const postIds = rawPosts.map(p => p.id)

      const { data: engagements } = await supabase
        .from('engagements')
        .select('post_id, type')
        .in('post_id', postIds)

      const { data: comments } = await supabase
        .from('comments')
        .select('post_id')
        .in('post_id', postIds)

      const allEng = engagements || []
      const allCom = comments || []

      const enriched = rawPosts.map(post => {
        const likes = allEng.filter(e => e.post_id === post.id && e.type === 'like').length
        const views = allEng.filter(e => e.post_id === post.id && e.type === 'view').length
        const shares = allEng.filter(e => e.post_id === post.id && e.type === 'share').length
        const saves = allEng.filter(e => e.post_id === post.id && e.type === 'save').length
        const commentsCount = allCom.filter(c => c.post_id === post.id).length

        const ageHours = (Date.now() - new Date(post.created_at).getTime()) / 3_600_000
        const recency = Math.max(0, 1 - ageHours / 72)
        const engagement = likes * 1 + commentsCount * 2 + shares * 0.5
        const reach = views > 0 ? Math.log10(views + 1) : 0
        const fair_score = Math.round((engagement * 0.5 + reach * 0.3 + recency * 100 * 0.2) * 10) / 10
        const trending_score = (likes * 2) + (shares * 3) + (commentsCount * 2) + views + fair_score

        return {
          ...post,
          likes_count: likes,
          views_count: views,
          shares_count: shares,
          saves_count: saves,
          comments_count: commentsCount,
          fair_score,
          trending_score
        }
      })

      const sortedByTrending = [...enriched].sort((a, b) => b.trending_score - a.trending_score)
      const topTrendingIds = sortedByTrending.slice(0, 5).map(p => p.id)

      let finalPosts = enriched.map(p => ({
        ...p,
        is_trending: topTrendingIds.includes(p.id)
      }))

      if (filter === 'Trending') {
        finalPosts = finalPosts.filter(p => p.is_trending)
          .sort((a, b) => b.trending_score - a.trending_score)
      } else if (filter === 'Boosted') {
        finalPosts = finalPosts.filter(p => p.fair_score >= 5)
          .sort((a, b) => b.fair_score - a.fair_score)
      } else if (filter === 'New') {
        finalPosts = finalPosts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      } else {
        finalPosts = finalPosts.sort((a, b) => b.fair_score - a.fair_score)
      }

      setPosts(finalPosts)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleEngage = async (postId, type) => {
    if (!user) return toast.error('Please login to engage')

    setPosts(prev => prev.map(p => {
      if (p.id !== postId) return p
      const key = `${type}s_count`
      return { ...p, [key]: (p[key] || 0) + 1 }
    }))

    try {
      const { error } = await supabase.from('engagements').insert({
        post_id: postId,
        user_id: user.id,
        type
      })
      if (error) throw error

      if (type === 'share') {
        await navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`)
        toast.success('Link copied to clipboard!')
      } else {
        toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)}d!`)
      }
    } catch (err) {
      setPosts(prev => prev.map(p => {
        if (p.id !== postId) return p
        const key = `${type}s_count`
        return { ...p, [key]: (p[key] || 1) - 1 }
      }))
      toast.error(`Failed to ${type} post`)
    }
  }

  const filteredPosts = posts.filter(post => {
    const q = searchQuery.toLowerCase()
    return (
      post.content?.toLowerCase().includes(q) ||
      post.users?.username?.toLowerCase().includes(q)
    )
  })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">

      <div className="lg:col-span-1 hidden lg:block space-y-6">
        <div className="bg-surface-2 rounded-2xl border border-border p-5">
          <h3 className="font-bold mb-4 flex items-center gap-2">
            <Filter className="w-4 h-4" /> Filters
          </h3>
          <div className="space-y-2">
            {['All', 'Trending', 'Boosted', 'New'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`w-full text-left px-4 py-2 rounded-lg text-sm font-medium transition ${filter === f ? 'bg-primary text-white' : 'text-text-muted hover:bg-surface hover:text-text-main'}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-surface-2 rounded-2xl border border-border p-5 space-y-4">
          <h3 className="font-bold text-sm text-text-muted uppercase tracking-wider">Active Policy</h3>
          <div className="space-y-3 font-mono text-sm">
            <div className="flex justify-between">
              <span className="text-text-main">Quality</span>
              <span className="text-primary">40%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-main">Recency</span>
              <span className="text-primary">35%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-main">Fairness</span>
              <span className="text-primary">25%</span>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-3 space-y-6">
        <div className="flex items-center gap-4 bg-surface-2 p-2 rounded-full border border-border">
          <div className="flex-1 flex items-center gap-2 px-4">
            <Search className="w-4 h-4 text-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts or users..."
              className="w-full bg-transparent border-none focus:outline-none text-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="text-text-muted hover:text-text-main transition text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <FeedSkeleton />
        ) : filteredPosts.length > 0 ? (
          <div className="space-y-6">
            {filteredPosts.map(post => (
              <PostCard key={post.id} post={post} onEngage={handleEngage} />
            ))}
          </div>
        ) : (
          <div className="text-center py-24 bg-surface-2 rounded-3xl border border-border">
            <div className="text-4xl mb-4">{searchQuery ? '🔍' : '📭'}</div>
            <h3 className="text-xl font-bold mb-2">
              {searchQuery ? `No results for "${searchQuery}"` : 'No posts yet'}
            </h3>
            <p className="text-text-muted mb-6">
              {searchQuery ? 'Try a different search term.' : 'Be the first to share something with the world.'}
            </p>
            {!searchQuery && (
              <Link to="/create" className="bg-primary text-white px-6 py-3 rounded-full font-medium hover:bg-primary/90 transition">
                Create Post
              </Link>
            )}
          </div>
        )}
      </div>

    </div>
  )
}