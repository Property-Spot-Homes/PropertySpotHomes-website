import { type NextRequest } from 'next/server'
import { updateSession } from '@/utils/supabase/middleware'

export async function middleware(request: NextRequest) {
  // This triggers our secure Supabase check on every page load
  return await updateSession(request)
}

export const config = {
  // This tells Next.js to run the middleware on all routes EXCEPT static files (images, css, etc.)
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api/cron|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
