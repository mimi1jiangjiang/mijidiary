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
  const date = searchParams.get('date');

  let query = client
    .from('records')
    .select('*')
    .eq('user_id', user.id)
    .order('date', { ascending: false });

  if (date) {
    query = query.eq('date', date);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (date) {
    return NextResponse.json({ data: data && data.length > 0 ? data[0] : null });
  }
  return NextResponse.json({ data });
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
  const { date, photo_url, text_content } = body;

  if (!date || !text_content) {
    return NextResponse.json({ error: '日期和文字内容不能为空' }, { status: 400 });
  }

  if (text_content.length < 50 || text_content.length > 100) {
    return NextResponse.json({ error: '文字内容需在50-100字之间' }, { status: 400 });
  }

  // Check if record already exists for this date
  const { data: existing } = await client
    .from('records')
    .select('id')
    .eq('user_id', user.id)
    .eq('date', date)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ error: '今天已经记录过了，可以编辑已有记录' }, { status: 409 });
  }

  const { data, error } = await client
    .from('records')
    .insert({
      user_id: user.id,
      date,
      photo_url: photo_url || null,
      text_content,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}

export async function PUT(req: NextRequest) {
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
  const { id, photo_url, text_content } = body;

  if (!id) {
    return NextResponse.json({ error: '记录ID不能为空' }, { status: 400 });
  }

  if (text_content && (text_content.length < 50 || text_content.length > 100)) {
    return NextResponse.json({ error: '文字内容需在50-100字之间' }, { status: 400 });
  }

  const updateData: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (photo_url !== undefined) updateData.photo_url = photo_url;
  if (text_content !== undefined) updateData.text_content = text_content;

  const { data, error } = await client
    .from('records')
    .update(updateData)
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: '记录不存在或无权修改' }, { status: 404 });
  return NextResponse.json({ data });
}
