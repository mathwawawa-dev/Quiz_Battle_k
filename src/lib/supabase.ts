import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    '[Gold Quest] Supabase 환경변수가 설정되지 않았습니다.\n' +
    'Vercel 대시보드 → Settings → Environment Variables에서\n' +
    'VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY를 추가하고 Redeploy 하세요.'
  )
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)
