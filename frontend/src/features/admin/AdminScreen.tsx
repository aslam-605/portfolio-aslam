import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, Eye, LogOut, Plus, Trash2 } from 'lucide-react'

import { Container } from '../../components/ui/Container'
import { getDefaultPreviewMode, getValidDeploymentUrl } from '../projects/preview'
import { apiBaseUrl, apiRequest, getAccessToken, setAccessToken } from '../../services/api'

type Project = {
  id: number; title: string; slug: string; subtitle: string; category: string; year: string
  description: string; problem: string; features: string[]; architecture: string
  seo_title: string; seo_description: string
  stack: string[]; accent: string; thumbnail: string | null; video_file: string | null
  screenshots: Array<{ id: number; image: string; alt_text: string }>
  video_url: string
  github_url: string; live_url: string; preview_mode: 'live' | 'image' | 'video'
  featured: boolean; published: boolean; display_order: number
}

type RecordItem = Record<string, unknown> & { id: number }
type Tab = 'overview' | 'profile' | 'theme' | 'sections' | 'projects' | 'skills' | 'timeline' | 'resume' | 'messages'

const tabs: Array<[Tab, string]> = [
  ['overview', 'Overview'], ['profile', 'Profile'], ['theme', 'Theme'],
  ['sections', 'Sections'], ['projects', 'Projects'], ['skills', 'Skills'],
  ['timeline', 'Timeline'], ['resume', 'Resume'], ['messages', 'Messages'],
]

export function AdminScreen() {
  const [authenticated, setAuthenticated] = useState(Boolean(getAccessToken()))
  const [tab, setTab] = useState<Tab>('overview')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [projects, setProjects] = useState<Project[]>([])
  const [profile, setProfile] = useState<RecordItem[]>([])
  const [theme, setTheme] = useState<RecordItem[]>([])
  const [sections, setSections] = useState<RecordItem[]>([])
  const [skills, setSkills] = useState<RecordItem[]>([])
  const [timeline, setTimeline] = useState<RecordItem[]>([])
  const [resumes, setResumes] = useState<RecordItem[]>([])
  const [messages, setMessages] = useState<RecordItem[]>([])
  const [overview, setOverview] = useState<Record<string, number>>({})
  const [editingProject, setEditingProject] = useState<Project | null>(null)

  const toArray = (data: { results?: RecordItem[] } | RecordItem[]) =>
    Array.isArray(data) ? data : data.results ?? []

  const load = useCallback(async () => {
    try {
      const [projectsData, profileData, themeData, sectionData, skillsData, timelineData, resumeData, messageData, stats] = await Promise.all([
        apiRequest<{ results?: Project[] } | Project[]>('/projects/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/profile/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/theme/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/sections/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/skills/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/timeline/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/resumes/'),
        apiRequest<{ results?: RecordItem[] } | RecordItem[]>('/contact/'),
        apiRequest<Record<string, number>>('/projects/overview/'),
      ])
      setProjects(toArray(projectsData as { results?: Project[] } | Project[]) as unknown as Project[])
      setProfile(toArray(profileData))
      setTheme(toArray(themeData))
      setSections(toArray(sectionData))
      setSkills(toArray(skillsData))
      setTimeline(toArray(timelineData))
      setResumes(toArray(resumeData))
      setMessages(toArray(messageData))
      setOverview(stats)
    } catch {
      setAuthenticated(false)
      setAccessToken(null)
    }
  }, [])

  useEffect(() => {
    if (authenticated) void load()
  }, [authenticated, load])

  const login = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    try {
      const response = await fetch(`${apiBaseUrl}/auth/login/`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      if (!response.ok) throw new Error('Invalid administrator credentials')
      const data = await response.json() as { access: string }
      setAccessToken(data.access)
      setAuthenticated(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Login failed')
    }
  }

  const saveRecord = async (path: string, item: RecordItem, method = 'PATCH') => {
    await apiRequest(`/${path}/${item.id}/`, { method, body: JSON.stringify(item) })
    await load()
  }

  const createRecord = async (path: string, item: Record<string, unknown>) => {
    await apiRequest(`/${path}/`, { method: 'POST', body: JSON.stringify(item) })
    await load()
  }

  const deleteRecord = async (path: string, item: RecordItem) => {
    if (!window.confirm('Delete this item?')) return
    await apiRequest(`/${path}/${item.id}/`, { method: 'DELETE' })
    await load()
  }

  const saveProject = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!editingProject) return
    const form = event.currentTarget
    const data = new FormData(form)
    const liveUrl = String(data.get('live_url') ?? '').trim()
    if (liveUrl && !getValidDeploymentUrl(liveUrl)) {
      setError('Use a valid HTTP(S) URL without embedded username or password.')
      const liveUrlInput = form.elements.namedItem('live_url')
      if (liveUrlInput instanceof HTMLInputElement) liveUrlInput.focus()
      return
    }
    const formData = new FormData()
    const fields = ['title', 'slug', 'subtitle', 'category', 'year', 'description', 'seo_title', 'seo_description', 'problem', 'architecture', 'accent', 'video_url', 'github_url', 'live_url', 'preview_mode']
    fields.forEach((field) => formData.set(field, String(data.get(field) ?? '')))
    formData.set('stack', JSON.stringify(String(data.get('stack') ?? '').split(',').map((value) => value.trim()).filter(Boolean)))
    formData.set('features', JSON.stringify(String(data.get('features') ?? '').split('\n').map((value) => value.trim()).filter(Boolean)))
    formData.set('display_order', String(data.get('display_order') ?? 0))
    formData.set('featured', data.get('featured') ? 'true' : 'false')
    formData.set('published', data.get('published') ? 'true' : 'false')
    const thumbnail = data.get('thumbnail')
    const hasThumbnail = thumbnail instanceof File && thumbnail.size > 0
    if (thumbnail instanceof File && thumbnail.size > 0) formData.set('thumbnail', thumbnail)
    const videoFile = data.get('video_file')
    const hasVideoFile = videoFile instanceof File && videoFile.size > 0
    if (videoFile instanceof File && videoFile.size > 0) formData.set('video_file', videoFile)

    try {
      const saved = await apiRequest<Project>(editingProject.id ? `/projects/${editingProject.slug}/` : '/projects/', {
        method: editingProject.id ? 'PATCH' : 'POST', body: formData,
      })
      const mediaToClear: Record<string, null> = {}
      if (editingProject.id && data.get('remove_thumbnail') && !hasThumbnail) mediaToClear.thumbnail = null
      if (editingProject.id && data.get('remove_video') && !hasVideoFile) mediaToClear.video_file = null
      if (Object.keys(mediaToClear).length) {
        await apiRequest(`/projects/${saved.slug}/`, { method: 'PATCH', body: JSON.stringify(mediaToClear) })
      }
      const screenshots = data.getAll('screenshots')
      for (const screenshot of screenshots) {
        if (screenshot instanceof File && screenshot.size) {
          const screenshotData = new FormData()
          screenshotData.set('project', String(saved.id))
          screenshotData.set('image', screenshot)
          await apiRequest('/screenshots/', { method: 'POST', body: screenshotData })
        }
      }
      setEditingProject(null)
      await load()
    } catch {
      setError('Project could not be saved.')
    }
  }

  const deleteProject = async (project: Project) => {
    if (!window.confirm(`Delete ${project.title}?`)) return
    await apiRequest(`/projects/${project.slug}/`, { method: 'DELETE' })
    await load()
  }

  if (!authenticated) {
    return (
      <Container className="flex min-h-[100svh] items-center py-28">
        <form onSubmit={login} className="w-full max-w-md border border-line bg-charcoal p-6 sm:p-10">
          <p className="mb-12 font-mono text-[10px] tracking-[0.18em] text-electric uppercase">Protected workspace</p>
          <h1 className="text-4xl font-medium tracking-[-0.05em]">Admin access</h1>
          <label className="mt-10 grid gap-3 text-[10px] tracking-[0.14em] text-silver/50 uppercase">Username<input value={username} onChange={(event) => setUsername(event.target.value)} required className="border-b border-line bg-transparent py-3 text-base text-paper outline-none focus:border-electric" /></label>
          <label className="mt-7 grid gap-3 text-[10px] tracking-[0.14em] text-silver/50 uppercase">Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required className="border-b border-line bg-transparent py-3 text-base text-paper outline-none focus:border-electric" /></label>
          {error && <p role="alert" className="mt-5 text-sm text-red-300">{error}</p>}
          <button type="submit" className="mt-9 flex min-h-12 w-full items-center justify-between rounded-full bg-paper px-5 text-xs font-semibold tracking-[0.12em] text-ink uppercase">Enter dashboard <ArrowRight className="size-4" /></button>
        </form>
      </Container>
    )
  }

  return (
    <Container className="min-h-[100svh] py-28">
      <div className="flex items-end justify-between border-b border-line pb-7">
        <div><p className="mb-3 font-mono text-[9px] tracking-[0.16em] text-electric uppercase">Portfolio CMS</p><h1 className="text-4xl font-medium tracking-[-0.05em]">Dashboard</h1></div>
        <button type="button" onClick={() => { setAccessToken(null); setAuthenticated(false) }} className="flex items-center gap-2 text-xs text-silver/60 hover:text-paper"><LogOut className="size-4" /> Sign out</button>
      </div>

      <div className="mt-7 flex gap-2 overflow-x-auto border-b border-line pb-4">
        {tabs.map(([key, label]) => <button type="button" key={key} onClick={() => setTab(key)} className={`shrink-0 rounded-full border px-4 py-2 text-[10px] tracking-[0.12em] uppercase ${tab === key ? 'border-electric bg-electric/10 text-electric' : 'border-line text-silver/50'}`}>{label}</button>)}
      </div>

      {tab === 'overview' && <div className="mt-8 grid grid-cols-2 gap-px overflow-hidden border border-line bg-line lg:grid-cols-4">
        {Object.entries(overview).map(([label, value]) => <div key={label} className="bg-ink px-5 py-8"><p className="mb-5 font-mono text-[9px] tracking-[0.12em] text-silver/40 uppercase">{label.replaceAll('_', ' ')}</p><p className="text-4xl">{value}</p></div>)}
      </div>}

      {tab === 'profile' && profile[0] && <form className="mt-8 grid max-w-4xl gap-5" onSubmit={async (event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const fields = ['name','professional_identity','headline','hero_name_primary','hero_name_secondary','hero_location','hero_available_text','location','email','github_url','linkedin_url','hero_statement','hero_roles','introduction','journey','approach','about_title','about_statement','contact_statement','seo_title','seo_description']
        const payload = Object.fromEntries(fields.map((key) => [key, String(data.get(key) ?? '')])) as unknown as RecordItem
        payload.animated_phrases = String(data.get('animated_phrases') ?? '').split('\n').map((phrase) => phrase.trim()).filter(Boolean)
        payload.interests = String(data.get('interests') ?? '').split('\n').map((interest) => interest.trim()).filter(Boolean)
        payload.id = profile[0].id
        payload.available = data.get('available') === 'on'
        await saveRecord('profile', payload)
      }}>
        {([
          ['name','Name'], ['professional_identity','Professional identity'], ['headline','Headline'], ['hero_name_primary','Hero first name'],
          ['hero_name_secondary','Hero second name'], ['hero_location','Hero location'], ['hero_available_text','Availability label'],
          ['location','Location'], ['email','Email'], ['github_url','GitHub URL'], ['linkedin_url','LinkedIn URL'],
        ] as const).map(([key,label]) => <label key={key} className="grid gap-2 text-xs text-silver/60">{label}<input name={key} defaultValue={String(profile[0][key] ?? '')} className="border-b border-line bg-transparent py-3 text-paper outline-none focus:border-electric" /></label>)}
        {([
          ['hero_statement','Hero statement'], ['hero_roles','Hero roles'], ['introduction','Introduction'],
          ['journey','Developer journey'], ['approach','Personal approach'], ['about_title','About title'], ['about_statement','About statement'], ['contact_statement','Contact statement'],
          ['seo_title','SEO page title'], ['seo_description','SEO description'],
        ] as const).map(([key,label]) => <label key={key} className="grid gap-2 text-xs text-silver/60">{label}<textarea name={key} defaultValue={String(profile[0][key] ?? '')} rows={3} className="resize-none border-b border-line bg-transparent py-3 text-paper outline-none focus:border-electric" /></label>)}
        <label className="grid gap-2 text-xs text-silver/60">Animated hero phrases (one per line)<textarea name="animated_phrases" defaultValue={Array.isArray(profile[0].animated_phrases) ? (profile[0].animated_phrases as string[]).join('\n') : ''} rows={4} className="resize-none border-b border-line bg-transparent py-3 text-paper outline-none focus:border-electric" /></label>
        <label className="grid gap-2 text-xs text-silver/60">Personal interests (one per line)<textarea name="interests" defaultValue={Array.isArray(profile[0].interests) ? (profile[0].interests as string[]).join('\n') : ''} rows={3} className="resize-none border-b border-line bg-transparent py-3 text-paper outline-none focus:border-electric" /></label>
        <label className="flex items-center gap-2 text-xs text-silver/60"><input type="checkbox" name="available" defaultChecked={Boolean(profile[0].available)} /> Available for opportunities</label>
        <button className="mt-3 min-h-12 max-w-xs rounded-full bg-paper text-xs font-semibold text-ink uppercase">Save profile</button>
      </form>}

      {tab === 'theme' && theme[0] && <form className="mt-8 grid max-w-4xl gap-5 sm:grid-cols-2" onSubmit={async (event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const fields = ['background','charcoal','card_background','paper','silver','accent','secondary_accent','highlight','font_sans','font_display','animation_style']
        const payload = Object.fromEntries(fields.map((key) => [key, String(data.get(key) ?? '')])) as unknown as RecordItem
        payload.id = theme[0].id
        payload.smooth_scroll = data.get('smooth_scroll') === 'on'
        payload.cursor_enabled = data.get('cursor_enabled') === 'on'
        payload.grain_enabled = data.get('grain_enabled') === 'on'
        await saveRecord('theme', payload)
      }}>
        {(['background','charcoal','card_background','paper','silver','accent','secondary_accent','highlight'] as const).map((key) => <label key={key} className="grid gap-2 text-xs capitalize text-silver/60">{key.replaceAll('_',' ')}<input name={key} type="color" defaultValue={String(theme[0][key])} className="h-12 w-full bg-transparent" /></label>)}
        <label className="grid gap-2 text-xs text-silver/60">Font sans<input name="font_sans" defaultValue={String(theme[0].font_sans)} className="border-b border-line bg-transparent py-3" /></label>
        <label className="grid gap-2 text-xs text-silver/60">Font display<input name="font_display" defaultValue={String(theme[0].font_display)} className="border-b border-line bg-transparent py-3" /></label>
        <label className="grid gap-2 text-xs text-silver/60">Animation style<select name="animation_style" defaultValue={String(theme[0].animation_style)} className="border-b border-line bg-charcoal py-3"><option value="cinematic">Cinematic</option><option value="expressive">Expressive</option><option value="minimal">Minimal</option></select></label>
        <div className="flex flex-wrap gap-6 py-3">
          {(['smooth_scroll','cursor_enabled','grain_enabled'] as const).map((key) => <label key={key} className="flex items-center gap-2 text-xs text-silver/60"><input type="checkbox" name={key} defaultChecked={Boolean(theme[0][key])} /> {key.replaceAll('_',' ')}</label>)}
        </div>
        <button className="col-span-full mt-3 min-h-12 max-w-xs rounded-full bg-paper text-xs font-semibold text-ink uppercase">Save appearance</button>
      </form>}

      {tab === 'sections' && <div className="mt-8 grid max-w-5xl gap-px border border-line bg-line">
        {sections.map((item) => <form key={item.id} className="grid gap-4 bg-ink p-5 sm:grid-cols-[0.16fr_0.22fr_0.22fr_0.16fr_auto]" onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); await saveRecord('sections', { ...item, label: String(data.get('label')), eyebrow: String(data.get('eyebrow')), title: String(data.get('title')), visible: data.get('visible') === 'on', published: data.get('published') === 'on', display_order: Number(data.get('display_order') ?? 0) } as RecordItem) }}>
          <span className="font-mono text-[10px] uppercase text-electric">{String(item.key)}</span>
          <input name="label" defaultValue={String(item.label)} aria-label="Section label" className="border-b border-line bg-transparent py-2" />
          <input name="eyebrow" defaultValue={String(item.eyebrow ?? '')} aria-label="Section eyebrow" className="border-b border-line bg-transparent py-2" />
          <input name="title" defaultValue={String(item.title ?? '')} aria-label="Section title" className="border-b border-line bg-transparent py-2" />
          <div className="flex items-center gap-3"><input type="checkbox" name="visible" defaultChecked={Boolean(item.visible)} aria-label="Visible" /><input type="checkbox" name="published" defaultChecked={Boolean(item.published)} aria-label="Published" /><input name="display_order" type="number" aria-label="Display order" defaultValue={String(item.display_order)} className="w-16 border-b border-line bg-transparent py-1" /><button className="text-xs text-silver/60">Save</button></div>
        </form>)}
      </div>}

      {tab === 'projects' && <div className="mt-8 grid gap-8 lg:grid-cols-[0.32fr_1fr]">
      <aside><button type="button" onClick={() => setEditingProject({ id: 0, title:'',slug:'',subtitle:'',category:'',year:'2026',description:'',seo_title:'',seo_description:'',problem:'',features:[],architecture:'',stack:[],accent:'#48E5E0',thumbnail:null,video_file:null,screenshots:[],video_url:'',github_url:'',live_url:'',preview_mode:'live',featured:false,published:true,display_order:projects.length })} className="flex w-full items-center justify-between border border-line px-5 py-4 text-xs uppercase"><span>New project</span><Plus className="size-4" /></button></aside>
        {editingProject ? <form onSubmit={saveProject} className="grid gap-5 border border-line p-5 sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-xs text-silver/60">Title<input name="title" defaultValue={editingProject.title} required className="border-b border-line bg-transparent py-3" /></label><label className="grid gap-2 text-xs text-silver/60">Slug<input name="slug" defaultValue={editingProject.slug} required className="border-b border-line bg-transparent py-3" /></label></div>
          <label className="grid gap-2 text-xs text-silver/60">Subtitle<input name="subtitle" defaultValue={editingProject.subtitle} className="border-b border-line bg-transparent py-3" /></label>
          <div className="grid gap-5 sm:grid-cols-3"><label className="grid gap-2 text-xs text-silver/60">Category<input name="category" defaultValue={editingProject.category} required className="border-b border-line bg-transparent py-3" /></label><label className="grid gap-2 text-xs text-silver/60">Year<input name="year" defaultValue={editingProject.year} className="border-b border-line bg-transparent py-3" /></label><label className="grid gap-2 text-xs text-silver/60">Order<input name="display_order" type="number" defaultValue={editingProject.display_order} className="border-b border-line bg-transparent py-3" /></label></div>
          <label className="grid gap-2 text-xs text-silver/60">Description<textarea name="description" defaultValue={editingProject.description} rows={3} className="resize-none border-b border-line bg-transparent py-3" /></label>
          <div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-xs text-silver/60">SEO title<input name="seo_title" defaultValue={editingProject.seo_title} className="border-b border-line bg-transparent py-3" /></label><label className="grid gap-2 text-xs text-silver/60">SEO description<input name="seo_description" defaultValue={editingProject.seo_description} className="border-b border-line bg-transparent py-3" /></label></div>
          <label className="grid gap-2 text-xs text-silver/60">Problem<textarea name="problem" defaultValue={editingProject.problem} rows={3} className="resize-none border-b border-line bg-transparent py-3" /></label>
          <label className="grid gap-2 text-xs text-silver/60">Architecture<textarea name="architecture" defaultValue={editingProject.architecture} rows={3} className="resize-none border-b border-line bg-transparent py-3" /></label>
          <label className="grid gap-2 text-xs text-silver/60">Key features (one per line)<textarea name="features" defaultValue={editingProject.features.join('\n')} rows={4} className="resize-none border-b border-line bg-transparent py-3" /></label>
          <label className="grid gap-2 text-xs text-silver/60">Technology tags<input name="stack" defaultValue={editingProject.stack.join(', ')} className="border-b border-line bg-transparent py-3" /></label>
          <div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-xs text-silver/60">GitHub URL<input name="github_url" type="url" defaultValue={editingProject.github_url} className="border-b border-line bg-transparent py-3" /></label><label className="grid gap-2 text-xs text-silver/60">Live deployment URL<input name="live_url" type="url" defaultValue={editingProject.live_url} autoComplete="url" placeholder="https://your-project.vercel.app" className="border-b border-line bg-transparent py-3" /></label></div>
          <div className="grid gap-2"><label htmlFor="project-preview-mode" className="text-xs text-silver/60">Preview mode</label><select id="project-preview-mode" name="preview_mode" defaultValue={editingProject.preview_mode ?? getDefaultPreviewMode(editingProject.live_url, editingProject.thumbnail, editingProject.video_file || editingProject.video_url)} className="min-h-12 border-b border-line bg-ink px-2 text-paper"><option value="live">Live website preview</option><option value="image">Static image preview</option><option value="video">Video preview</option></select><p className="text-xs text-silver/50">Live is selected automatically when a valid deployment URL is available.</p></div>
          <div className="grid gap-5 sm:grid-cols-2"><label className="grid gap-2 text-xs text-silver/60">Video URL<input name="video_url" defaultValue={editingProject.video_url} className="border-b border-line bg-transparent py-3" /></label><label className="grid gap-2 text-xs text-silver/60">Accent<input name="accent" type="color" defaultValue={editingProject.accent} className="h-12 w-full" /></label></div>
          {editingProject.thumbnail && <div className="flex items-center gap-4"><img src={editingProject.thumbnail} alt="Current project thumbnail" className="h-16 w-24 object-cover" /><label className="flex items-center gap-2 text-xs text-silver/60"><input name="remove_thumbnail" type="checkbox" /> Remove current thumbnail</label></div>}
          <label className="grid gap-2 text-xs text-silver/60">Thumbnail<input name="thumbnail" type="file" accept="image/*" className="py-3" /></label>
          {editingProject.video_file && <div className="flex items-center gap-4"><a href={editingProject.video_file} target="_blank" rel="noreferrer" className="text-xs text-electric">View current video preview ↗</a><label className="flex items-center gap-2 text-xs text-silver/60"><input name="remove_video" type="checkbox" /> Remove current video</label></div>}
          <label className="grid gap-2 text-xs text-silver/60">Video preview (.mp4, .webm, .mov)<input name="video_file" type="file" accept="video/mp4,video/webm,video/quicktime" className="py-3" /></label>
          <label className="grid gap-2 text-xs text-silver/60">Screenshots (multiple)<input name="screenshots" type="file" accept="image/*" multiple className="py-3" /></label>
          {editingProject.screenshots?.length > 0 && <div className="grid gap-3 sm:grid-cols-2">{editingProject.screenshots.map((screen) => <div key={screen.id} className="flex items-center justify-between gap-3 border border-line p-2"><img src={screen.image} alt={screen.alt_text || 'Project screenshot'} className="h-14 w-20 object-cover" /><button type="button" onClick={() => void deleteRecord('screenshots', { id: screen.id })} className="text-xs text-silver/60 hover:text-red-300">Remove</button></div>)}</div>}
          <div className="flex gap-6"><label className="flex items-center gap-2 text-xs text-silver/60"><input type="checkbox" name="featured" defaultChecked={editingProject.featured} /> Featured</label><label className="flex items-center gap-2 text-xs text-silver/60"><input type="checkbox" name="published" defaultChecked={editingProject.published} /> Published</label></div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <div className="flex flex-wrap gap-3"><button type="submit" className="min-h-12 rounded-full bg-paper px-6 text-xs font-semibold text-ink uppercase">Save project</button>{editingProject.id && <button type="button" onClick={() => window.open(`/projects/${editingProject.slug}?preview=1`, '_blank')} className="flex min-h-12 items-center gap-2 rounded-full border border-line px-5 text-xs uppercase"><Eye className="size-4" /> Live preview</button>}<button type="button" onClick={() => setEditingProject(null)} className="text-xs text-silver/50">Cancel</button></div>
        </form> : <div className="border-t border-line">{projects.map((project) => <div key={project.id} className="grid gap-4 border-b border-line py-5 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center"><div><p className="text-lg">{project.title}</p><p className="mt-1 font-mono text-[9px] uppercase text-silver/40">{project.category} · {project.published ? 'Published' : 'Draft'}</p></div><button type="button" onClick={() => window.open(`/projects/${project.slug}?preview=1`, '_blank')} className="text-xs text-silver/50"><Eye className="size-4" /></button><button type="button" onClick={() => setEditingProject(project)} className="text-xs text-silver/60">Edit</button><button type="button" onClick={() => void deleteProject(project)} className="text-silver/40"><Trash2 className="size-4" /></button></div>)}</div>}
      </div>}

      {tab === 'skills' && <div className="mt-8 max-w-4xl">
        <button type="button" onClick={() => void createRecord('skills', { name: 'New skill', category: 'Programming Languages', display_order: skills.length, published: true })} className="mb-5 flex min-h-12 items-center gap-3 border border-line px-5 text-xs uppercase"><Plus className="size-4" /> Add skill</button>
        {skills.map((item) => <form key={item.id} className="grid gap-4 border-b border-line py-4 sm:grid-cols-[0.4fr_0.4fr_auto_auto]" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); void saveRecord('skills', { ...item, name: String(data.get('name')), category: String(data.get('category')), display_order: Number(data.get('display_order')), published: data.get('published') === 'on' } as RecordItem) }}>
          <input name="name" defaultValue={String(item.name)} className="border-b border-line bg-transparent py-2" /><input name="category" defaultValue={String(item.category)} className="border-b border-line bg-transparent py-2" /><input name="display_order" type="number" defaultValue={String(item.display_order)} className="w-20 border-b border-line bg-transparent py-2" /><label className="flex items-center gap-2 text-xs"><input name="published" type="checkbox" defaultChecked={Boolean(item.published)} /> <button>Save</button><button type="button" onClick={() => void deleteRecord('skills', item)}><Trash2 className="size-4" /></button></label>
        </form>)}
      </div>}

      {tab === 'timeline' && <div className="mt-8 max-w-5xl">
        <button type="button" onClick={() => void createRecord('timeline', { type:'education', title:'New timeline entry', organization:'', location:'', start_date:'2026', end_date:'', description:'', display_order:timeline.length, published:true })} className="mb-5 flex min-h-12 items-center gap-3 border border-line px-5 text-xs uppercase"><Plus className="size-4" /> Add entry</button>
        {timeline.map((item) => <form key={item.id} className="grid gap-4 border-b border-line py-5 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); void saveRecord('timeline', { ...item, type:String(data.get('type')), title:String(data.get('title')), organization:String(data.get('organization')), location:String(data.get('location')), start_date:String(data.get('start_date')), end_date:String(data.get('end_date')), description:String(data.get('description')), published:data.get('published')==='on' } as RecordItem) }}>
          <select name="type" defaultValue={String(item.type)} className="border-b border-line bg-charcoal py-3"><option value="education">Education</option><option value="experience">Experience</option><option value="project">Project</option><option value="certification">Certification</option></select>
          <input name="title" defaultValue={String(item.title)} className="border-b border-line bg-transparent py-3" /><input name="organization" defaultValue={String(item.organization ?? '')} className="border-b border-line bg-transparent py-3" />
          <input name="location" defaultValue={String(item.location ?? '')} className="border-b border-line bg-transparent py-3" /><input name="start_date" defaultValue={String(item.start_date)} className="border-b border-line bg-transparent py-3" /><input name="end_date" defaultValue={String(item.end_date ?? '')} className="border-b border-line bg-transparent py-3" />
          <textarea name="description" defaultValue={String(item.description ?? '')} rows={2} className="resize-none border-b border-line bg-transparent py-3 sm:col-span-2" /><div className="flex items-center gap-3"><label className="flex gap-2 text-xs"><input type="checkbox" name="published" defaultChecked={Boolean(item.published)} /> Published</label><button>Save</button><button type="button" onClick={() => void deleteRecord('timeline',item)}><Trash2 className="size-4" /></button></div>
        </form>)}
      </div>}

      {tab === 'resume' && <div className="mt-8 max-w-3xl"><form className="grid gap-5" onSubmit={async (event) => { event.preventDefault(); const data = new FormData(event.currentTarget); const file = data.get('file'); if (!(file instanceof File) || !file.size) return; const payload = new FormData(); payload.set('title', String(data.get('title'))); payload.set('published', data.get('published') ? 'true':'false'); payload.set('file', file); await apiRequest('/resumes/', { method:'POST', body:payload }); await load() }}>
        <label className="grid gap-2 text-xs text-silver/60">Resume title<input name="title" defaultValue="Curriculum Vitae" className="border-b border-line bg-transparent py-3" /></label>
        <label className="grid gap-2 text-xs text-silver/60">PDF file<input name="file" type="file" accept=".pdf,application/pdf" className="py-3" /></label>
        <label className="flex items-center gap-2 text-xs text-silver/60"><input type="checkbox" name="published" defaultChecked /> Published</label>
        <button className="min-h-12 max-w-xs rounded-full bg-paper text-xs font-semibold text-ink uppercase">Upload resume</button>
      </form>{resumes.map((item) => <div key={item.id} className="mt-6 flex items-center justify-between border-b border-line py-5"><a href={String(item.file)} target="_blank" rel="noreferrer" className="text-sm">{String(item.title)}</a><button type="button" onClick={() => void deleteRecord('resumes',item)}><Trash2 className="size-4" /></button></div>)}</div>}

      {tab === 'messages' && <div className="mt-8 max-w-5xl border-t border-line">{messages.map((item) => <div key={item.id} className="grid gap-3 border-b border-line py-6 sm:grid-cols-[0.22fr_0.78fr_auto]"><div><p className="text-sm">{String(item.name)}</p><p className="mt-1 text-xs text-silver/40">{String(item.email)}</p></div><div><p className="text-sm leading-6 text-silver/70">{String(item.message)}</p></div><button type="button" onClick={() => void apiRequest(`/contact/${item.id}/`, { method:'PATCH', body:JSON.stringify({...item, reviewed: true}) }).then(load)} className="text-xs text-silver/50">{item.reviewed ? 'Reviewed' : 'Mark reviewed'}</button></div>)}</div>}
    </Container>
  )
}
