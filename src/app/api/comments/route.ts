import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

export async function GET(req: NextRequest) {
  const token = req.headers.get('x-session');
  if (!token) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const client = getSupabaseClient(token);
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: '认证失败' }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const record_id = searchParams.get('record_id');

  if (!record_id) {
    return NextResponse.json({ error: 'record_id不能为空' }, { status: 400 });
  }

  const { data, error } = await client
    .from('comments')
    .select('id, record_id, user_id, content, created_at')
    .eq('record_id', record_id)
    .order('created_at', { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Fetch nicknames for comment authors
  const userIds = [...new Set((data || []).map((c: { user_id: string }) => c.user_id))];
  let profiles: { id: string; nickname: string }[] = [];
  if (userIds.length > 0) {
    const { data: profileData } = await client
      .from('profiles')
      .select('id, nickname')
      .in('id', userIds);
    profiles = profileData || [];
  }

  const enrichedData = (data || []).map((c: { user_id: string }) => {
    const profile = profiles.find((p: { id: string }) => p.id === c.user_id);
    return { ...c, nickname: profile?.nickname || '' };
  });

  return NextResponse.json({ data: enrichedData });
}

export async function POST(req: NextRequest) {
  const token = req.headers.get('x-session');
  if (!token) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const client = getSupabaseClient(token);
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: '认证失败' }, { status: 401 });
  }

  const body = await req.json();
  const { record_id, content } = body;

  if (!record_id || !content) {
    return NextResponse.json({ error: '记录ID和留言内容不能为空' }, { status: 400 });
  }

  const { data, error } = await client
    .from('comments')
    .insert({
      record_id,
      user_id: user.id,
      content,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}
