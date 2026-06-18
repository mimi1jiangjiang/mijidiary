'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface Friend {
  request_id: string;
  friend_id: string;
  nickname: string;
  friends_since: string;
}

interface PendingRequest {
  request_id: string;
  sender_id: string;
  nickname: string;
  created_at: string;
}

interface SentRequest {
  request_id: string;
  receiver_id: string;
  nickname: string;
  created_at: string;
}

interface SearchResult {
  id: string;
  nickname: string;
  friend_status: 'none' | 'pending_sent' | 'pending_received' | 'accepted';
}

export default function FriendsPage() {
  const { user, session } = useAuth();
  const router = useRouter();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [pending, setPending] = useState<PendingRequest[]>([]);
  const [sent, setSent] = useState<SentRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<'friends' | 'search'>('friends');
  const [loading, setLoading] = useState(true);

  const fetchFriends = useCallback(async () => {
    if (!session) return;
    try {
      const res = await fetch('/api/friends', {
        headers: { 'x-session': session.access_token },
      });
      const data = await res.json();
      if (data.friends) setFriends(data.friends);
      if (data.pending) setPending(data.pending);
      if (data.sent) setSent(data.sent);
    } catch (err) {
      console.error('获取好友列表失败:', err);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    fetchFriends();
  }, [user, router, fetchFriends]);

  const handleSearch = async () => {
    if (!session || !searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const res = await fetch(`/api/friends/search?q=${encodeURIComponent(searchQuery.trim())}`, {
        headers: { 'x-session': session.access_token },
      });
      const data = await res.json();
      setSearchResults(data.data || []);
    } catch (err) {
      console.error('搜索失败:', err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendRequest = async (receiverId: string) => {
    if (!session) return;
    try {
      const res = await fetch('/api/friends', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session': session.access_token,
        },
        body: JSON.stringify({ receiver_id: receiverId }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      // 更新搜索结果中的状态
      setSearchResults((prev) =>
        prev.map((r) =>
          r.id === receiverId ? { ...r, friend_status: 'pending_sent' } : r
        )
      );
    } catch (err) {
      console.error('发送请求失败:', err);
    }
  };

  const handleAcceptRequest = async (requestId: string) => {
    if (!session) return;
    try {
      const res = await fetch('/api/friends', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-session': session.access_token,
        },
        body: JSON.stringify({ request_id: requestId, action: 'accept' }),
      });
      const data = await res.json();
      if (data.error) {
        alert(data.error);
        return;
      }
      fetchFriends();
    } catch (err) {
      console.error('接受请求失败:', err);
    }
  };

  const handleRejectRequest = async (requestId: string) => {
    if (!session) return;
    try {
      await fetch('/api/friends', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-session': session.access_token,
        },
        body: JSON.stringify({ request_id: requestId, action: 'reject' }),
      });
      fetchFriends();
    } catch (err) {
      console.error('拒绝请求失败:', err);
    }
  };

  const handleRemoveFriend = async (friendId: string, nickname: string) => {
    if (!session) return;
    if (!confirm(`确定要删除好友 ${nickname} 吗？删除后将无法查看对方的记录。`)) return;
    try {
      await fetch(`/api/friends?friend_id=${friendId}`, {
        method: 'DELETE',
        headers: { 'x-session': session.access_token },
      });
      fetchFriends();
    } catch (err) {
      console.error('删除好友失败:', err);
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#FFF5F8]">
      {/* 顶部导航 */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-[#FDDCE6]">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => router.push('/')}
            className="text-[#9B8A9E] hover:text-[#4A3347] transition-colors"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold text-[#4A3347]">好友</h1>
          <div className="w-6" />
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4">
        {/* Tab 切换 */}
        <div className="flex bg-white rounded-2xl p-1 mb-4 shadow-sm">
          <button
            onClick={() => setActiveTab('friends')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all ${
              activeTab === 'friends'
                ? 'bg-[#F8A4B8] text-white shadow-sm'
                : 'text-[#9B8A9E] hover:text-[#4A3347]'
            }`}
          >
            好友列表
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`flex-1 py-2.5 rounded-xl text-sm font-medium transition-all relative ${
              activeTab === 'search'
                ? 'bg-[#F8A4B8] text-white shadow-sm'
                : 'text-[#9B8A9E] hover:text-[#4A3347]'
            }`}
          >
            添加好友
            {pending.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#E8758A] text-white text-xs rounded-full flex items-center justify-center">
                {pending.length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'friends' && (
          <div className="space-y-4">
            {/* 待处理请求 */}
            {pending.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-[#9B8A9E] mb-2 px-1">
                  好友请求 ({pending.length})
                </h2>
                <div className="space-y-2">
                  {pending.map((req) => (
                    <div
                      key={req.request_id}
                      className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#FDDCE6] flex items-center justify-center text-[#E8758A] text-lg">
                          🐱
                        </div>
                        <div>
                          <p className="text-[#4A3347] font-medium text-sm">{req.nickname}</p>
                          <p className="text-[#9B8A9E] text-xs">请求添加好友</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAcceptRequest(req.request_id)}
                          className="px-4 py-1.5 bg-[#F8A4B8] text-white text-xs rounded-full hover:bg-[#E8758A] transition-colors"
                        >
                          接受
                        </button>
                        <button
                          onClick={() => handleRejectRequest(req.request_id)}
                          className="px-4 py-1.5 bg-[#FDDCE6] text-[#9B8A9E] text-xs rounded-full hover:bg-[#F8A4B8] hover:text-white transition-colors"
                        >
                          拒绝
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 已发送请求 */}
            {sent.length > 0 && (
              <div>
                <h2 className="text-sm font-medium text-[#9B8A9E] mb-2 px-1">
                  等待回复 ({sent.length})
                </h2>
                <div className="space-y-2">
                  {sent.map((req) => (
                    <div
                      key={req.request_id}
                      className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#FDDCE6] flex items-center justify-center text-[#E8758A] text-lg">
                          🐱
                        </div>
                        <div>
                          <p className="text-[#4A3347] font-medium text-sm">{req.nickname}</p>
                          <p className="text-[#9B8A9E] text-xs">等待对方确认</p>
                        </div>
                      </div>
                      <span className="text-xs text-[#9B8A9E] bg-[#FDDCE6] px-3 py-1 rounded-full">
                        已发送
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 好友列表 */}
            <div>
              <h2 className="text-sm font-medium text-[#9B8A9E] mb-2 px-1">
                我的好友 ({friends.length})
              </h2>
              {friends.length === 0 ? (
                <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
                  <div className="text-4xl mb-3 animate-bounce">🐾</div>
                  <p className="text-[#9B8A9E] text-sm">还没有好友哦</p>
                  <p className="text-[#9B8A9E] text-xs mt-1">去「添加好友」搜索添加吧~</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {friends.map((friend) => (
                    <div
                      key={friend.request_id}
                      className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between"
                    >
                      <div
                        className="flex items-center gap-3 cursor-pointer flex-1"
                        onClick={() => router.push(`/friends/${friend.friend_id}`)}
                      >
                        <div className="w-10 h-10 rounded-full bg-[#FDDCE6] flex items-center justify-center text-[#E8758A] text-lg">
                          🐱
                        </div>
                        <div>
                          <p className="text-[#4A3347] font-medium text-sm">{friend.nickname}</p>
                          <p className="text-[#9B8A9E] text-xs">
                            好友自 {new Date(friend.friends_since).toLocaleDateString('zh-CN')}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveFriend(friend.friend_id, friend.nickname);
                        }}
                        className="text-[#9B8A9E] hover:text-[#E8758A] transition-colors p-1"
                        title="删除好友"
                      >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'search' && (
          <div>
            {/* 搜索框 */}
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="输入昵称搜索用户..."
                className="flex-1 px-4 py-2.5 bg-white rounded-xl border border-[#FDDCE6] text-[#4A3347] placeholder:text-[#9B8A9E] text-sm focus:outline-none focus:border-[#F8A4B8] transition-colors"
              />
              <button
                onClick={handleSearch}
                disabled={isSearching}
                className="px-5 py-2.5 bg-[#F8A4B8] text-white text-sm rounded-xl hover:bg-[#E8758A] transition-colors disabled:opacity-50"
              >
                {isSearching ? '搜索中...' : '搜索'}
              </button>
            </div>

            {/* 搜索结果 */}
            {searchResults.length > 0 ? (
              <div className="space-y-2">
                {searchResults.map((result) => (
                  <div
                    key={result.id}
                    className="bg-white rounded-2xl p-4 shadow-sm flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#FDDCE6] flex items-center justify-center text-[#E8758A] text-lg">
                        🐱
                      </div>
                      <p className="text-[#4A3347] font-medium text-sm">{result.nickname}</p>
                    </div>
                    {result.friend_status === 'none' && (
                      <button
                        onClick={() => handleSendRequest(result.id)}
                        className="px-4 py-1.5 bg-[#F8A4B8] text-white text-xs rounded-full hover:bg-[#E8758A] transition-colors"
                      >
                        添加好友
                      </button>
                    )}
                    {result.friend_status === 'pending_sent' && (
                      <span className="text-xs text-[#9B8A9E] bg-[#FDDCE6] px-3 py-1 rounded-full">
                        已发送请求
                      </span>
                    )}
                    {result.friend_status === 'pending_received' && (
                      <span className="text-xs text-[#F8A4B8] bg-[#FDDCE6] px-3 py-1 rounded-full">
                        对方请求中
                      </span>
                    )}
                    {result.friend_status === 'accepted' && (
                      <span className="text-xs text-[#7EC8A0] bg-green-50 px-3 py-1 rounded-full">
                        已是好友
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : searchQuery && !isSearching ? (
              <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
                <div className="text-4xl mb-3">🔍</div>
                <p className="text-[#9B8A9E] text-sm">没有找到相关用户</p>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
                <div className="text-4xl mb-3 animate-bounce">🐱</div>
                <p className="text-[#9B8A9E] text-sm">搜索昵称来添加好友吧~</p>
                <p className="text-[#9B8A9E] text-xs mt-1">成为好友后可以互相查看笔记和留言</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
