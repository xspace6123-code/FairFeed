import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../contexts/AuthContext'
import toast from 'react-hot-toast'
import { Image, Link as LinkIcon, Type, Video, X } from 'lucide-react'

export default function CreatePost() {
  const { user } = useAuth()
  const navigate = useNavigate()
  
  const [content, setContent] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [tags, setTags] = useState([])
  const [tagInput, setTagInput] = useState('')
  const [type, setType] = useState('text')
  const [loading, setLoading] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [uploadingVideo, setUploadingVideo] = useState(false)

  const handleAddTag = (e) => {
    if (e.key === 'Enter' && tagInput.trim() !== '') {
      e.preventDefault()
      const newTag = tagInput.trim().replace(/^#/, '')
      if (!tags.includes(newTag)) setTags([...tags, newTag])
      setTagInput('')
    }
  }

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) return toast.error('Image must be under 5MB')

    setUploadingImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const filePath = `${user.id}/${Date.now()}.${fileExt}`
      const { error: uploadError } = await supabase.storage.from('post-media').upload(filePath, file)
      if (uploadError) throw uploadError
      const { data } = supabase.storage.from('post-media').getPublicUrl(filePath)
      setMediaUrl(data.publicUrl)
      toast.success('Image uploaded!')
    } catch (err) {
      toast.error('Image upload failed: ' + err.message)
    } finally {
      setUploadingImage(false)
    }
  }

  const handleVideoUpload = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > 50 * 1024 * 1024) return toast.error('Video must be under 50MB')

    setUploadingVideo(true)
    try {
      const fileExt = file.name.split('.').pop()
      const filePath = `${user.id}/${Date.now()}.${fileExt}`
      const { error: uploadError } = await supabase.storage.from('post-media').upload(filePath, file)
      if (uploadError) throw uploadError
      const { data } = supabase.storage.from('post-media').getPublicUrl(filePath)
      setMediaUrl(data.publicUrl)
      toast.success('Video uploaded!')
    } catch (err) {
      toast.error('Video upload failed: ' + err.message)
    } finally {
      setUploadingVideo(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!content.trim()) return toast.error('Post content cannot be empty')
    if (uploadingImage || uploadingVideo) return toast.error('Please wait for upload to finish')
    
    setLoading(true)
    try {
      if (!user.username) {
        const username = user.email.split('@')[0]
        const { error: profileError } = await supabase.from('users').upsert({
          id: user.id,
          email: user.email,
          username,
          role: 'creator'
        }, { onConflict: 'id' })
        if (profileError) {
          toast.error('Failed to create user profile')
          setLoading(false)
          return
        }
      }

      let finalContent = content
      if (tags.length > 0) {
        finalContent += '\n\n' + tags.map(t => `#${t}`).join(' ')
      }

      const { error } = await supabase.from('posts').insert({
        user_id: user.id,
        content: finalContent,
        media_url: mediaUrl || null,
        cohort_window: new Date().toISOString().slice(0, 13)
      })

      if (error) throw error
      toast.success('Post live! FairScore calculating...')
      navigate('/feed')
    } catch (err) {
      toast.error(err.message || 'Failed to create post')
    } finally {
      setLoading(false)
    }
  }

  const isUploading = uploadingImage || uploadingVideo

  return (
    <div className="max-w-3xl mx-auto py-8">
      <h1 className="text-3xl font-display font-bold mb-8">Create New Post</h1>
      
      <div className="bg-surface-2 p-6 md:p-8 rounded-3xl border border-border">
        <div className="flex gap-2 mb-6 p-1 bg-surface rounded-xl overflow-x-auto">
          {[
            { id: 'text', icon: Type, label: 'Text' },
            { id: 'image', icon: Image, label: 'Image' },
            { id: 'video', icon: Video, label: 'Video' },
            { id: 'link', icon: LinkIcon, label: 'Link' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => { setType(t.id); setMediaUrl('') }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap ${type === t.id ? 'bg-surface-2 text-text-main shadow' : 'text-text-muted hover:text-text-main hover:bg-surface-2/50'}`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <textarea
              className="w-full h-40 bg-surface border border-border rounded-xl p-4 text-text-main focus:outline-none focus:border-primary transition resize-none placeholder:text-text-muted/50 text-lg"
              placeholder="What's on your mind? Share your thoughts, code, or ideas..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>

          {type !== 'text' && (
            <div className="space-y-2">
              <label className="block text-sm font-medium text-text-muted">
                {type === 'image' ? 'Upload Image' : type === 'video' ? 'Upload Video' : 'Link URL'}
              </label>

              {type === 'image' && (
                <div className="space-y-3">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition text-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:bg-primary/20 file:text-primary cursor-pointer"
                  />
                  {uploadingImage && <p className="text-sm text-text-muted animate-pulse">Uploading image...</p>}
                  {mediaUrl && (
                    <div className="relative rounded-xl overflow-hidden border border-border">
                      <img src={mediaUrl} alt="Preview" className="w-full max-h-64 object-cover" />
                      <button type="button" onClick={() => setMediaUrl('')} className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black transition">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {type === 'video' && (
                <div className="space-y-3">
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition text-sm file:mr-4 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-sm file:bg-primary/20 file:text-primary cursor-pointer"
                  />
                  {uploadingVideo && <p className="text-sm text-text-muted animate-pulse">Uploading video...</p>}
                  {mediaUrl && (
                    <div className="relative rounded-xl overflow-hidden border border-border">
                      <video src={mediaUrl} controls className="w-full max-h-64" />
                      <button type="button" onClick={() => setMediaUrl('')} className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1 hover:bg-black transition">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}

              {type === 'link' && (
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://"
                  className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition"
                />
              )}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-sm font-medium text-text-muted">Tags</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {tags.map(tag => (
                <span key={tag} className="bg-primary/20 text-primary border border-primary/30 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                  #{tag}
                  <button type="button" onClick={() => removeTag(tag)} className="hover:text-white transition">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="Type a tag and press Enter"
              className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-text-main focus:outline-none focus:border-primary transition text-sm"
            />
          </div>

          <div className="pt-6 border-t border-border flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-text-muted">
              <span className="w-4 h-4 rounded-full border border-text-muted flex items-center justify-center text-[10px]">i</span>
              Your post will be scored automatically.
            </div>
            <button
              type="submit"
              disabled={loading || isUploading || !content.trim()}
              className="bg-primary text-white px-8 py-3 rounded-full font-bold hover:bg-primary/90 transition disabled:opacity-50"
            >
              {loading ? 'Publishing...' : isUploading ? 'Uploading...' : 'Publish Post →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}