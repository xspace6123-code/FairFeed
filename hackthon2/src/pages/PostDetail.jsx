import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { ArrowLeft, Flame } from 'lucide-react'

export default function PostDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  
  const [post, setPost] = useState(null)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPostAndComments()
  }, [id])

  const fetchPostAndComments = async () => {
    setLoading(true)
    try {
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .select('*, users(username, avatar_url)')
        .eq('id', id)
        .single()
      
      if (postError) throw postError
      setPost(postData)

      const { data: commentsData, error: commentsError } = await supabase
        .from('comments')
        .select('*, users(username, avatar_url)')
        .eq('post_id', id)
        .order('created_at', { ascending: false })

      if (commentsError) throw commentsError
      setComments(commentsData || [])
      
      // If user is logged in, record a 'view' engagement
      if (user && postData) {
        await supabase.from('engagements').insert({
          post_id: id,
          user_id: user.id,
          type: 'view'
        })
      }
      
    } catch (err) {
      console.error(err)
      toast.error("Failed to load post")
    } finally {
      setLoading(false)
    }
  }

  const handleEngagement = async (type) => {
    if (!user) return toast.error("Please login to engage")
    try {
      await supabase.from('engagements').insert({
        post_id: id,
        user_id: user.id,
        type
      })
      // Optimistically update counts
      setPost(p => ({...p, [`${type}s_count`]: (p[`${type}s_count`] || 0) + 1}))
      toast.success(`${type} recorded!`)
    } catch(err) {
      toast.error(`Failed to record ${type}`)
    }
  }

  const submitComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim() || !user) return

    try {
      const { data, error } = await supabase.from('comments').insert({
        post_id: id,
        user_id: user.id,
        content: newComment
      }).select('*, users(username, avatar_url)').single()

      if (error) throw error
      
      setComments([data, ...comments])
      setNewComment('')
      handleEngagement('comment') // record as engagement
    } catch (err) {
      toast.error('Failed to post comment')
    }
  }

  if (loading) return <div className="text-center py-20">Loading...</div>
  if (!post) return <div className="text-center py-20">Post not found</div>

  return (
    <div className="max-w-3xl mx-auto py-8 space-y-8">
      <Link to="/feed" className="inline-flex items-center gap-2 text-text-muted hover:text-text-main transition">
        <ArrowLeft className="w-4 h-4" /> Back to Feed
      </Link>

      {/* Main Post */}
      <div className="bg-surface-2 border border-border p-6 md:p-8 rounded-3xl space-y-6">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-surface overflow-hidden">
              <img src={post.users?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.users?.username}`} alt="avatar" />
            </div>
            <div>
              <div className="font-bold text-lg text-text-main flex items-center gap-2">
                {post.users?.username}
                {post.is_trending && <span className="text-xs bg-trending/20 text-trending px-2 py-0.5 rounded-full flex items-center gap-1"><Flame className="w-3 h-3"/> Trending</span>}
              </div>
              <div className="text-sm text-text-muted">
                {new Date(post.created_at).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
        
        <p className="text-text-main whitespace-pre-wrap text-lg leading-relaxed">{post.content}</p>
        
        {post.media_url && (
  <div className="rounded-2xl overflow-hidden border border-border mt-4">
    {post.media_url.match(/\.(mp4|webm|ogg|mov)$/i) ? (
      <video src={post.media_url} controls className="w-full max-h-96" />
    ) : (
      <img src={post.media_url} alt="Post media" className="w-full h-auto object-cover max-h-96" />
    )}
  </div>
)}
        
        <div className="flex items-center gap-8 text-text-muted py-4 border-y border-border/50">
          <button onClick={() => handleEngagement('like')} className="flex items-center gap-2 hover:text-primary transition">♡ {post.likes_count || 0}</button>
          <button onClick={() => handleEngagement('comment')} className="flex items-center gap-2 hover:text-primary transition">💬 {post.comments_count || 0}</button>
          <button onClick={() => handleEngagement('share')} className="flex items-center gap-2 hover:text-primary transition">↗ {post.shares_count || 0}</button>
          <button onClick={() => handleEngagement('save')} className="flex items-center gap-2 hover:text-primary transition">🔖 {post.saves_count || 0}</button>
        </div>

        {/* Score Breakdown */}
        <div className="bg-surface border border-border rounded-2xl p-6 space-y-4">
          <h3 className="font-bold flex items-center gap-2 text-sm tracking-wider uppercase text-text-muted">
            📊 FairScore Breakdown
          </h3>
          
          <div className="space-y-3 font-mono text-sm">
            <div className="flex items-center gap-4">
              <span className="w-32 text-text-muted">Quality Score</span>
              <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                <div className="h-full bg-text-main" style={{ width: `${Math.min(100, post.quality_score)}%` }}></div>
              </div>
              <span className="w-12 text-right">{Number(post.quality_score).toFixed(1)}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="w-32 text-text-muted">Recency Score</span>
              <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                <div className="h-full bg-text-main" style={{ width: `${Math.min(100, post.recency_score)}%` }}></div>
              </div>
              <span className="w-12 text-right">{Number(post.recency_score).toFixed(1)}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="w-32 text-text-muted">Fairness Boost</span>
              <div className="flex-1 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                <div className="h-full bg-fair" style={{ width: `${Math.min(100, post.fairness_score)}%` }}></div>
              </div>
              <span className="w-12 text-right text-fair">+{Number(post.fairness_score).toFixed(1)}</span>
            </div>
            <div className="pt-3 border-t border-border flex items-center gap-4 font-bold text-lg">
              <span className="w-32 text-text-main">Total FairScore</span>
              <div className="flex-1"></div>
              <span className="w-12 text-right text-accent">{Number(post.fair_score).toFixed(1)}</span>
            </div>
          </div>
          
          {post.fairness_score > 0 && (
            <div className="mt-4 p-3 bg-fair/10 border border-fair/20 rounded-xl flex items-start gap-3">
              <span className="text-fair">⚖️</span>
              <p className="text-sm text-text-main/90">
                <span className="text-fair font-bold">Fairness boost applied.</span> This post had fewer initial impressions compared to its cohort average, so we're giving it a boost to ensure it gets a fair chance to be seen.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Comments */}
      <div className="space-y-6">
        <h3 className="font-display font-bold text-xl">Comments ({comments.length})</h3>
        
        {user ? (
          <form onSubmit={submitComment} className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-surface overflow-hidden flex-shrink-0">
              <img src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} alt="avatar" />
            </div>
            <div className="flex-1 flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 bg-surface-2 border border-border rounded-full px-5 py-3 text-sm focus:outline-none focus:border-primary transition"
              />
              <button 
                type="submit" 
                disabled={!newComment.trim()}
                className="bg-primary text-white px-6 rounded-full font-medium text-sm hover:bg-primary/90 transition disabled:opacity-50"
              >
                Post
              </button>
            </div>
          </form>
        ) : (
          <div className="p-4 bg-surface-2 border border-border rounded-xl text-center text-sm text-text-muted">
            <Link to="/auth" className="text-primary hover:underline">Log in</Link> to join the conversation.
          </div>
        )}

        <div className="space-y-4 pt-4">
          {comments.map(c => (
            <div key={c.id} className="flex gap-4">
              <div className="w-10 h-10 rounded-full bg-surface overflow-hidden flex-shrink-0 mt-1">
                <img src={c.users?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.users?.username}`} alt="avatar" />
              </div>
              <div className="flex-1 bg-surface-2 p-4 rounded-2xl rounded-tl-sm border border-border">
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-bold text-sm text-text-main">{c.users?.username}</span>
                  <span className="text-xs text-text-muted">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="text-sm text-text-main">{c.content}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
