import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET /api/profiles?id=xxx - 获取用户资料
export async function GET(request: NextRequest) {
  const sessionToken = request.headers.get('x-session');
  if (!sessionToken) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const supabase = getSupabaseClient(sessionToken);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: '登录已过期' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const profileId = searchParams.get('id');

  if (!profileId) {
    return NextResponse.json({ error: '缺少用户ID' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('id, nickname')
    .eq('id', profileId)
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
