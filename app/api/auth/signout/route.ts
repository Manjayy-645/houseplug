import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"
import { getCanonicalOrigin } from "@/lib/utils"

export async function POST(request: Request) {
  const supabase = createClient()
  await supabase.auth.signOut()

  const origin = getCanonicalOrigin(request.url)
  return NextResponse.redirect(new URL("/login", origin), {
    status: 303
  })
}
