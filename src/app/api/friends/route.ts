import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

// GET /api/friends - 获取好友列表和待处理请求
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

  // 获取已接受的好友请求（包含双向）
  const { data: acceptedRequests, error: friendsError } = await supabase
    .from('friend_requests')
    .select('id, sender_id, receiver_id, created_at, updated_at')
    .eq('status', 'accepted')
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

  if (friendsError) {
    return NextResponse.json({ error: friendsError.message }, { status: 500 });
  }

  // 获取好友的 profile 信息
  const friendIds = (acceptedRequests || []).map((r: { sender_id: string; receiver_id: string }) =>
    r.sender_id === user.id ? r.receiver_id : r.sender_id
  );

  let profiles: { id: string; nickname: string }[] = [];
  if (friendIds.length > 0) {
    const { data: profileData } = await supabase
      .from('profiles')
      .select('id, nickname')
      .in('id', friendIds);
    profiles = profileData || [];
  }

  // 获取待处理的请求（收到的）
  const { data: pendingReceived, error: pendingError } = await supabase
    .from('friend_requests')
    .select('id, sender_id, created_at')
    .eq('receiver_id', user.id)
    .eq('status', 'pending');

  if (pendingError) {
    return NextResponse.json({ error: pendingError.message }, { status: 500 });
  }

  // 获取发送者的 profile
  const senderIds = (pendingReceived || []).map((r: { sender_id: string }) => r.sender_id);
  let senderProfiles: { id: string; nickname: string }[] = [];
  if (senderIds.length > 0) {
    const { data: senderData } = await supabase
      .from('profiles')
      .select('id, nickname')
      .in('id', senderIds);
    senderProfiles = senderData || [];
  }

  // 获取已发出的待处理请求
  const { data: pendingSent } = await supabase
    .from('friend_requests')
    .select('id, receiver_id, created_at')
    .eq('sender_id', user.id)
    .eq('status', 'pending');

  const sentReceiverIds = (pendingSent || []).map((r: { receiver_id: string }) => r.receiver_id);
  let sentProfiles: { id: string; nickname: string }[] = [];
  if (sentReceiverIds.length > 0) {
    const { data: sentData } = await supabase
      .from('profiles')
      .select('id, nickname')
      .in('id', sentReceiverIds);
    sentProfiles = sentData || [];
  }

  // 组装好友列表
  const friends = (acceptedRequests || []).map((r: { id: string; sender_id: string; receiver_id: string; created_at: string }) => {
    const friendId = r.sender_id === user.id ? r.receiver_id : r.sender_id;
    const profile = profiles.find((p: { id: string }) => p.id === friendId);
    return {
      request_id: r.id,
      friend_id: friendId,
      nickname: profile?.nickname || '未知用户',
      friends_since: r.created_at,
    };
  });

  // 组装待处理请求
  const pending = (pendingReceived || []).map((r: { id: string; sender_id: string; created_at: string }) => {
    const profile = senderProfiles.find((p: { id: string }) => p.id === r.sender_id);
    return {
      request_id: r.id,
      sender_id: r.sender_id,
      nickname: profile?.nickname || '未知用户',
      created_at: r.created_at,
    };
  });

  // 组装已发送请求
  const sent = (pendingSent || []).map((r: { id: string; receiver_id: string; created_at: string }) => {
    const profile = sentProfiles.find((p: { id: string }) => p.id === r.receiver_id);
    return {
      request_id: r.id,
      receiver_id: r.receiver_id,
      nickname: profile?.nickname || '未知用户',
      created_at: r.created_at,
    };
  });

  return NextResponse.json({ friends, pending, sent });
}

// POST /api/friends - 发送好友请求
export async function POST(request: NextRequest) {
  const sessionToken = request.headers.get('x-session');
  if (!sessionToken) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const supabase = getSupabaseClient(sessionToken);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: '登录已过期' }, { status: 401 });
  }

  const body = await request.json();
  const { receiver_id } = body;

  if (!receiver_id) {
    return NextResponse.json({ error: '缺少接收者ID' }, { status: 400 });
  }

  if (receiver_id === user.id) {
    return NextResponse.json({ error: '不能给自己发好友请求' }, { status: 400 });
  }

  // 检查是否已经是好友或已有请求
  const { data: existing } = await supabase
    .from('friend_requests')
    .select('id, status')
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${receiver_id}),and(sender_id.eq.${receiver_id},receiver_id.eq.${user.id})`);

  if (existing && existing.length > 0) {
    const existingRequest = existing[0];
    if (existingRequest.status === 'accepted') {
      return NextResponse.json({ error: '已经是好友了' }, { status: 400 });
    }
    if (existingRequest.status === 'pending') {
      return NextResponse.json({ error: '已发送过好友请求，请等待对方处理' }, { status: 400 });
    }
    // 如果是 rejected，允许重新发送
  }

  const { data, error } = await supabase
    .from('friend_requests')
    .insert({
      sender_id: user.id,
      receiver_id,
      status: 'pending',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// PUT /api/friends - 处理好友请求（接受/拒绝）
export async function PUT(request: NextRequest) {
  const sessionToken = request.headers.get('x-session');
  if (!sessionToken) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const supabase = getSupabaseClient(sessionToken);
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: '登录已过期' }, { status: 401 });
  }

  const body = await request.json();
  const { request_id, action } = body;

  if (!request_id || !action) {
    return NextResponse.json({ error: '缺少参数' }, { status: 400 });
  }

  if (!['accept', 'reject'].includes(action)) {
    return NextResponse.json({ error: '无效操作' }, { status: 400 });
  }

  // 验证该请求是发给自己的
  const { data: friendRequest, error: findError } = await supabase
    .from('friend_requests')
    .select('id, receiver_id, status')
    .eq('id', request_id)
    .single();

  if (findError || !friendRequest) {
    return NextResponse.json({ error: '请求不存在' }, { status: 404 });
  }

  if (friendRequest.receiver_id !== user.id) {
    return NextResponse.json({ error: '无权操作此请求' }, { status: 403 });
  }

  if (friendRequest.status !== 'pending') {
    return NextResponse.json({ error: '该请求已处理' }, { status: 400 });
  }

  const newStatus = action === 'accept' ? 'accepted' : 'rejected';
  const { data, error } = await supabase
    .from('friend_requests')
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq('id', request_id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

// DELETE /api/friends - 删除好友
export async function DELETE(request: NextRequest) {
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
  const friendId = searchParams.get('friend_id');

  if (!friendId) {
    return NextResponse.json({ error: '缺少好友ID' }, { status: 400 });
  }

  // 删除好友关系（双向）
  const { error } = await supabase
    .from('friend_requests')
    .delete()
    .eq('status', 'accepted')
    .or(`and(sender_id.eq.${user.id},receiver_id.eq.${friendId}),and(sender_id.eq.${friendId},receiver_id.eq.${user.id})`);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
