export type Status = 'draft' | 'pending' | 'published'
export type Role = 'admin' | 'user'

export interface User {
  id: number
  name: string
  email: string
  role: Role
  is_active: boolean
  created_at: string
}
export interface Category {
  id: number
  name: string
  slug: string
}
export interface Author {
  id: number
  name: string
  role: Role
}
export interface PostSummary {
  id: number
  title: string
  slug: string
  summary: string
  cover_image_url: string | null
  status: Status
  category: Category | null
  tags: string[]
  author: Author
  created_at: string
  updated_at: string
  published_at: string | null
}
export interface Post extends PostSummary {
  content: string
}
export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}
export interface Stats {
  total: number
  published: number
  drafts: number
  pending: number
  comments: number
  users: number
  last_published_at: string | null
}
export interface Comment {
  id: number
  post_id: number
  body: string
  author: Author
  created_at: string
  updated_at: string | null
}
export interface AdminComment extends Comment {
  post_title: string
  post_slug: string
}
export interface Build {
  build_id: string
  created_at: string
  posts_count: number
  pages: number
  seconds: number
  log: string
  deployed_at: string | null
  deploy_url: string | null
  deploy_state: string | null
}
export interface SiteState {
  builder_online: boolean
  vercel_configured: boolean
  outdated: boolean
  build: Build | null
  last_deploy: Build | null
}
export interface Landing {
  site_name: string
  nav: { label: string; url: string }[]
  hero: { visible: boolean; badge: string; title: string; subtitle: string; search_placeholder: string; image_url: string }
  latest: { visible: boolean; title: string; limit: number }
  featured: { visible: boolean; title: string; post_ids: number[] }
  categories: { visible: boolean; title: string }
  about: { visible: boolean; title: string; text: string; image_url: string }
  footer_text: string
  theme: { primary_color: string; secondary_color: string }
  updated_at?: string | null
}

export interface DayMetrics {
  fecha: string
  visitas: number
  visitantes: number
}
export interface Metrics {
  online: boolean
  visitas: number
  visitantes_unicos: number
  tiempo_promedio: number
  tiempo_total: number
  total_visitas: number
  total_visitantes: number
  variacion_visitas: number | null
  variacion_visitantes: number | null
  por_dia: DayMetrics[]
  mas_vistas: { slug: string; titulo: string; visitas: number; visitantes: number; tiempo_promedio: number }[]
}
