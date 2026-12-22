// Cleans admin input before it reaches the database
import { BadRequest, pick } from '@/lib/api'
import { slugify } from '@/lib/utils'

const PROJECT_FIELDS = ['title', 'slug', 'description', 'longDescription', 'techStack', 'githubUrl', 'liveUrl', 'imageUrl', 'featured', 'order', 'status'] as const
export const SKILL_FIELDS = ['name', 'category', 'level', 'icon', 'order'] as const
export const EXPERIENCE_FIELDS = ['company', 'role', 'description', 'highlights', 'startDate', 'endDate', 'current', 'location', 'type', 'order'] as const

function cleanUrl(value: unknown): string {
  const url = String(value ?? '').trim()
  if (!url) return ''
  // Accept "github.com/x", reject javascript:, data: and other schemes
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(url) ? url : `https://${url}`
  if (!/^https?:\/\//i.test(withScheme)) throw new BadRequest('Links must start with http:// or https://')
  return withScheme
}

export function cleanProject(body: Record<string, unknown>) {
  const data: Record<string, unknown> = pick(body, PROJECT_FIELDS)
  for (const key of ['githubUrl', 'liveUrl', 'imageUrl']) {
    if (key in data) data[key] = cleanUrl(data[key])
  }
  if (typeof data.techStack === 'string') {
    data.techStack = data.techStack.split(',').map(s => s.trim()).filter(Boolean)
  }
  if ('slug' in data) {
    const slug = slugify(String(data.slug || data.title || ''))
    if (slug) data.slug = slug
    else delete data.slug
  }
  return data
}
