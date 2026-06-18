import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET /api/friends/search?q=keyword - 搜索用户（按昵称）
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
  const query = searchParams.get('q');

  if (!query || query.trim().length === 0) {
    return NextResponse.json({ data: [] });
  }

  // 按昵称搜索，排除自己
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nickname')
    .ilike('nickname', `%${query.trim()}%`)
    .neq('id', user.id)
    .limit(20);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 查询与这些用户的好友关系状态
  const userIds = (data || []).map((p: { id: string }) => p.id);
  let relations: { sender_id: string; receiver_id: string; status: string }[] = [];
  if (userIds.length > 0) {
    const { data: relationData } = await supabase
      .from('friend_requests')
      .select('sender_id, receiver_id, status')
      .or(`and(sender_id.eq.${user.id},receiver_id.in.(${userIds.join(',')})),and(sender_id.in.(${userIds.join(',')}),receiver_id.eq.${user.id})`);
    relations = relationData || [];
  }

  const results = (data || []).map((p: { id: string; nickname: string }) => {
    const relation = relations.find(
      (r: { sender_id: string; receiver_id: string; status: string }) =>
        (r.sender_id === user.id && r.receiver_id === p.id) ||
        (r.sender_id === p.id && r.receiver_id === user.id)
    );
    let friendStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted' = 'none';
    if (relation) {
      if (relation.status === 'accepted') {
        friendStatus = 'accepted';
      } else if (relation.status === 'pending') {
        friendStatus = relation.sender_id === user.id ? 'pending_sent' : 'pending_received';
      }
    }
    return {
      id: p.id,
      nickname: p.nickname,
      friend_status: friendStatus,
    };
  });

  return NextResponse.json({ data: results });
}
