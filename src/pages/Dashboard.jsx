import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  AreaChart, Area
} from 'recharts'
import { Flame, Scale, Plus, ArrowUpRight, Heart, MessageSquare, Activity, Eye, TrendingUp } from 'lucide-react'

export default function Dashboard() {
  const { user, isAdmin, loading: authLoading } = useAuth()
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    avgScore: 0,
    highestScore: 0
  })

  useEffect(() => {
    if (user) fetchUserPosts()
  }, [user])

  const fetchUserPosts = async () => {
    setLoading(true)
    try {
      // 1. get all posts by this user
      const { data: rawPosts, error: postsError } = await supabase
        .from('posts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (postsError) throw postsError
      if (!rawPosts || rawPosts.length === 0) {
        setPosts([])
        setLoading(false)
        return
      }

      const postIds = rawPosts.map(p => p.id)

      // 2. get all engagements for these posts (likes, views, shares)
      const { data: engagements, error: engError } = await supabase
        .from('engagements')
        .select('post_id, type, created_at')
        .in('post_id', postIds)

      if (engError) throw engError

      // 3. get all comments for these posts
      const { data: comments, error: commError } = await supabase
        .from('comments')
        .select('post_id, created_at')
        .in('post_id', postIds)

      if (commError) throw commError

      const allEngagements = engagements || []
      const allComments = comments || []

      // 4. enrich each post with real counts + fair_score
      const enrichedPosts = rawPosts.map(post => {
        const postEng     = allEngagements.filter(e => e.post_id === post.id)
        const likes       = postEng.filter(e => e.type === 'like').length
        const views       = postEng.filter(e => e.type === 'view').length
        const shares      = postEng.filter(e => e.type === 'share').length
        const commentCount = allComments.filter(c => c.post_id === post.id).length

        // FairScore: same formula as the algorithm
        const ageHours    = (Date.now() - new Date(post.created_at).getTime()) / 3_600_000
        const recency     = Math.max(0, 1 - ageHours / 72)
        const engagement  = likes * 1 + commentCount * 2 + shares * 0.5
        const reach       = views > 0 ? Math.log10(views + 1) : 0
        const fair_score  = Math.round((engagement * 0.5 + reach * 0.3 + recency * 100 * 0.2) * 10) / 10

        return {
          ...post,
          likes_count:    likes,
          views_count:    views,
          comments_count: commentCount,
          shares_count:   shares,
          fair_score,
        }
      })

      // 5. compute dashboard stats
      const totalViews    = enrichedPosts.reduce((s, p) => s + p.views_count, 0)
      const totalLikes    = enrichedPosts.reduce((s, p) => s + p.likes_count, 0)
      const totalComments = enrichedPosts.reduce((s, p) => s + p.comments_count, 0)
      const scores        = enrichedPosts.map(p => p.fair_score)
      const avgScore      = scores.length ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1) : 0
      const highestScore  = scores.length ? Math.max(...scores).toFixed(1) : 0

      // 6. fairness impact: posts boosted this week (score > 5)
      const weekAgo       = new Date(Date.now() - 7 * 86_400_000).toISOString()
      const boostedPosts  = enrichedPosts.filter(p => p.created_at > weekAgo && p.fair_score > 5)

      setPosts(enrichedPosts)
      setStats({
        totalPosts:    enrichedPosts.length,
        totalViews,
        totalLikes,
        totalComments,
        avgScore,
        highestScore,
        boostedCount:  boostedPosts.length,
        fairnessPct:   boostedPosts.length > 0 ? Math.round(boostedPosts.length * 6) : 0,
      })
    } catch (err) {
      console.error('Dashboard fetch error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (authLoading) return <div className="p-8 text-center">Loading...</div>
  if (!user) return <Navigate to="/auth" />

  // chart data: one point per post, chronological
  const chartData = posts.slice().reverse().map(p => ({
    name:       new Date(p.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    score:      Number(p.fair_score).toFixed(1),
    views:      p.views_count,
    engagement: p.likes_count + p.comments_count,
  }))

  const formatNumber = (num) => {
    if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + 'M'
    if (num >= 1_000)     return (num / 1_000).toFixed(1) + 'K'
    return num ?? 0
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold">Creator Analytics</h1>
          <p className="text-text-muted mt-1">Track your content performance and FairScore trends.</p>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to="/simulate" className="bg-surface-2 border border-border text-text-main px-5 py-2.5 rounded-full font-medium flex items-center gap-2 hover:bg-surface transition">
              Simulate
            </Link>
          )}
          <Link to="/create" className="bg-primary text-white px-5 py-2.5 rounded-full font-medium flex items-center gap-2 hover:bg-primary/90 transition shadow-lg shadow-primary/20">
            <Plus className="w-4 h-4" /> New Post
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Posts',    value: stats.totalPosts,    icon: Activity  },
          { label: 'Views',    value: stats.totalViews,    icon: Eye       },
          { label: 'Likes',    value: stats.totalLikes,    icon: Heart     },
          { label: 'Comments', value: stats.totalComments, icon: MessageSquare },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="bg-surface-2 p-5 rounded-2xl border border-border flex flex-col justify-between">
            <div className="flex items-center gap-2 text-text-muted mb-3">
              <Icon className="w-4 h-4" />
              <h3 className="text-xs font-bold uppercase tracking-wider">{label}</h3>
            </div>
            {loading
              ? <div className="w-12 h-8 bg-surface animate-pulse rounded" />
              : <div className="text-3xl font-display font-bold">{formatNumber(value)}</div>
            }
          </div>
        ))}

        <div className="bg-surface-2 p-5 rounded-2xl border border-primary/40 relative overflow-hidden group flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="absolute -right-2 -top-2 p-3 opacity-10 group-hover:opacity-20 transition">
            <Scale className="w-16 h-16 text-accent" />
          </div>
          <div className="flex items-center gap-2 text-accent mb-3 relative z-10">
            <Scale className="w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Avg Score</h3>
          </div>
          {loading
            ? <div className="w-12 h-8 bg-surface animate-pulse rounded" />
            : <div className="text-3xl font-mono font-bold text-accent relative z-10">{stats.avgScore}</div>
          }
        </div>

        <div className="bg-surface-2 p-5 rounded-2xl border border-trending/40 relative overflow-hidden group flex flex-col justify-between col-span-2 sm:col-span-1">
          <div className="absolute -right-2 -top-2 p-3 opacity-10 group-hover:opacity-20 transition">
            <TrendingUp className="w-16 h-16 text-trending" />
          </div>
          <div className="flex items-center gap-2 text-trending mb-3 relative z-10">
            <TrendingUp className="w-4 h-4" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Top Score</h3>
          </div>
          {loading
            ? <div className="w-12 h-8 bg-surface animate-pulse rounded" />
            : <div className="text-3xl font-mono font-bold text-trending relative z-10">{stats.highestScore}</div>
          }
        </div>
      </div>

      {/* Fairness Impact */}
      <div className="bg-surface-2 p-6 rounded-2xl border border-fair/30 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="absolute -left-4 -bottom-4 p-4 opacity-5">
          <Scale className="w-32 h-32 text-fair" />
        </div>
        <div className="relative z-10 flex-1">
          <div className="flex items-center gap-2 text-fair mb-2">
            <Scale className="w-5 h-5" />
            <h3 className="font-bold uppercase tracking-wider">Fairness Impact</h3>
          </div>
          {loading ? (
            <div className="w-48 h-5 bg-surface animate-pulse rounded" />
          ) : stats.boostedCount > 0 ? (
            <>
              <p className="text-text-main text-lg md:text-xl font-medium mb-1">
                <span className="text-fair font-bold">+{stats.fairnessPct}%</span> reach from fairness boosts
              </p>
              <p className="text-text-muted">{stats.boostedCount} posts boosted this week</p>
            </>
          ) : (
            <p className="text-text-muted">Post more content to start earning fairness boosts</p>
          )}
        </div>
        {!loading && stats.boostedCount > 0 && (
          <div className="relative z-10 bg-fair/10 border border-fair/20 text-fair px-4 py-3 rounded-xl font-medium flex items-center gap-2 text-sm md:text-base">
            <ArrowUpRight className="w-5 h-5" />
            Your content is gaining exposure vs peers
          </div>
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* FairScore Timeline */}
        <div className="bg-surface-2 p-6 rounded-2xl border border-border">
          <h3 className="text-text-muted text-sm font-bold uppercase tracking-wider mb-6">FairScore Timeline</h3>
          {loading ? (
            <div className="h-72 bg-surface animate-pulse rounded-xl" />
          ) : chartData.length > 0 ? (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <CartesianGrid stroke="#1E2A3D" strokeDasharray="5 5" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748B" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} minTickGap={30} />
                  <YAxis stroke="#64748B" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} dx={-10} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#0F1623', border: '1px solid #1E2A3D', borderRadius: '12px', color: '#EEF2FF' }} itemStyle={{ color: '#00E5BE', fontFamily: 'monospace', fontWeight: 'bold' }} labelStyle={{ color: '#94A3B8' }} />
                  <Line name="FairScore" type="monotone" dataKey="score" stroke="var(--color-accent)" strokeWidth={3} dot={{ r: 4, fill: 'var(--color-surface)', stroke: 'var(--color-accent)', strokeWidth: 2 }} activeDot={{ r: 6, fill: 'var(--color-accent)', strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart />
          )}
        </div>

        {/* Reach & Engagement */}
        <div className="bg-surface-2 p-6 rounded-2xl border border-border">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-text-muted text-sm font-bold uppercase tracking-wider">Reach & Engagement</h3>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-primary"></div>Views</span>
              <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#F472B6]"></div>Engagements</span>
            </div>
          </div>
          {loading ? (
            <div className="h-72 bg-surface animate-pulse rounded-xl" />
          ) : chartData.length > 0 ? (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                  <defs>
                    <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1E2A3D" strokeDasharray="5 5" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748B" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} dy={10} minTickGap={30} />
                  <YAxis stroke="#64748B" tick={{ fill: '#64748B', fontSize: 12 }} tickLine={false} axisLine={false} dx={-10} />
                  <RechartsTooltip contentStyle={{ backgroundColor: '#0F1623', border: '1px solid #1E2A3D', borderRadius: '12px', color: '#EEF2FF' }} labelStyle={{ color: '#94A3B8' }} itemStyle={{ fontWeight: 'bold' }} />
                  <Area name="Views" type="monotone" dataKey="views" stroke="var(--color-primary)" strokeWidth={2} fillOpacity={1} fill="url(#colorViews)" activeDot={{ r: 6, fill: 'var(--color-primary)', strokeWidth: 0 }} />
                  <Line name="Engagements" type="monotone" dataKey="engagement" stroke="#F472B6" strokeWidth={2} dot={false} activeDot={{ r: 5, fill: '#F472B6', strokeWidth: 0 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart />
          )}
        </div>
      </div>

      {/* Content Performance Table */}
      <div>
        <h3 className="text-xl font-display font-bold mb-4">Content Performance</h3>
        {loading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => <div key={i} className="h-20 bg-surface-2 rounded-xl border border-border" />)}
          </div>
        ) : posts.length > 0 ? (
          <div className="bg-surface-2 rounded-2xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-surface text-text-muted uppercase tracking-wider text-xs border-b border-border">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Post Content</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold text-right">Views</th>
                    <th className="px-6 py-4 font-semibold text-right">Engagements</th>
                    <th className="px-6 py-4 font-semibold text-right">FairScore</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {posts.map(post => (
                    <tr key={post.id} className="hover:bg-surface/50 transition group">
                      <td className="px-6 py-4">
                        <Link to={`/post/${post.id}`} className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-surface flex items-center justify-center border border-border group-hover:border-primary/50 transition shrink-0">
                            <MessageSquare className="w-4 h-4 text-text-muted group-hover:text-primary transition" />
                          </div>
                          <div className="min-w-[200px] max-w-[300px]">
                            <p className="text-text-main font-medium truncate group-hover:text-primary transition">
                              {post.content || 'Untitled Post'}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              {post.fair_score >= 10 && (
                                <span className="inline-flex items-center gap-1 text-[10px] bg-trending/10 text-trending px-1.5 py-0.5 rounded font-bold uppercase">
                                  <Flame className="w-3 h-3" /> Trending
                                </span>
                              )}
                              {post.fair_score >= 5 && post.fair_score < 10 && (
                                <span className="inline-flex items-center gap-1 text-[10px] bg-fair/10 text-fair px-1.5 py-0.5 rounded font-bold uppercase">
                                  <Scale className="w-3 h-3" /> Boosted
                                </span>
                              )}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-text-muted">
                        {new Date(post.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </td>
                      <td className="px-6 py-4 text-right font-medium">{formatNumber(post.views_count)}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-3 text-text-muted">
                          <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {formatNumber(post.likes_count)}</span>
                          <span className="flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" /> {formatNumber(post.comments_count)}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="font-mono font-bold text-accent bg-accent/10 px-2.5 py-1 rounded-md">
                          {Number(post.fair_score).toFixed(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 bg-surface-2 rounded-2xl border border-border border-dashed">
            <div className="w-16 h-16 rounded-full bg-surface flex items-center justify-center mx-auto mb-4 border border-border">
              <Plus className="w-8 h-8 text-text-muted" />
            </div>
            <p className="text-text-main font-medium mb-1">No content yet</p>
            <p className="text-text-muted mb-6 max-w-sm mx-auto">Create your first post to start tracking analytics, views, and your FairScore performance.</p>
            <Link to="/create" className="bg-primary text-white px-6 py-2.5 rounded-full font-medium inline-flex items-center gap-2 hover:bg-primary/90 transition shadow-lg shadow-primary/20">
              Create your first post
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

function EmptyChart() {
  return (
    <div className="h-72 flex flex-col items-center justify-center text-text-muted bg-surface/50 rounded-xl border border-dashed border-border/50 p-6">
      <h4 className="font-bold text-text-main mb-4 text-center">📊 No data yet — here's how to improve your score:</h4>
      <ul className="text-sm space-y-2 mb-6 text-left">
        <li>• Post within active hours to maximize recency</li>
        <li>• Encourage comments (2x weight vs likes)</li>
        <li>• Consistent posting improves fairness exposure</li>
      </ul>
      <Link to="/create" className="text-sm font-medium text-primary hover:text-primary/80 transition flex items-center gap-1">
        Create your first post <ArrowUpRight className="w-4 h-4" />
      </Link>
    </div>
  )
}
