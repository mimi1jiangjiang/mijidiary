'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

interface Record {
  id: string;
  date: string;
  photo_urls: string[];
  text_content: string;
  created_at: string;
}

export default function FriendRecordsPage() {
  const { user, session } = useAuth();
  const router = useRouter();
  const params = useParams();
  const friendId = params.id as string;
  const [records, setRecords] = useState<Record[]>([]);
  const [nickname, setNickname] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchRecords = useCallback(async () => {
    if (!session || !friendId) return;
    try {
      // 获取好友昵称
      const supabaseRes = await fetch('/api/friends', {
        headers: { 'x-session': session.access_token },
      });
      const friendsData = await supabaseRes.json();
      const friend = friendsData.friends?.find(
        (f: { friend_id: string }) => f.friend_id === friendId
      );
      if (friend) {
        setNickname(friend.nickname);
      } else {
        // 不是好友，不能查看
        setNickname('未知用户');
      }

      // 获取好友的记录
      const res = await fetch(`/api/records?user_id=${friendId}`, {
        headers: { 'x-session': session.access_token },
      });
      const data = await res.json();
      if (data.data) {
        setRecords(data.data);
      }
    } catch (err) {
      console.error('获取记录失败:', err);
    } finally {
      setLoading(false);
    }
  }, [session, friendId]);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }
    fetchRecords();
  }, [user, router, fetchRecords]);

  const formatDate = (dateStr: string, createdAt?: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const month = d.getMonth() + 1;
    const day = d.getDate();
    const weekday = weekdays[d.getDay()];
    const datePart = `${month}月${day}日 ${weekday}`;
    if (createdAt) {
      const ct = new Date(createdAt);
      const hours = ct.getHours().toString().padStart(2, '0');
      const minutes = ct.getMinutes().toString().padStart(2, '0');
      return `${datePart} ${hours}:${minutes}`;
    }
    return datePart;
  };

  const getPreview = (text: string) => {
    return text.length > 50 ? text.slice(0, 50) + '...' : text;
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-[#FFF5F8]">
      {/* 顶部导航 */}
      <div className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-[#FDDCE6]">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => router.push('/friends')}
            className="text-[#9B8A9E] hover:text-[#4A3347] transition-colors"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <h1 className="text-lg font-semibold text-[#4A3347]">
            {nickname || '好友'}的日记
          </h1>
          <div className="w-6" />
        </div>
      </div>

      <div className="max-w-lg mx-auto px-4 py-4">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-2 border-[#F8A4B8] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : records.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 shadow-sm text-center">
            <div className="text-4xl mb-3 animate-bounce">📝</div>
            <p className="text-[#9B8A9E] text-sm">{nickname}还没有写过日记</p>
          </div>
        ) : (
          <div className="space-y-3">
            {records.map((record) => (
              <div
                key={record.id}
                onClick={() => router.push(`/record/${record.id}?from=friend`)}
                className="bg-white rounded-2xl p-4 shadow-sm cursor-pointer hover:shadow-md transition-all active:scale-[0.98]"
              >
                <div className="flex gap-3">
                  {record.photo_urls && record.photo_urls.length > 0 && (
                    <div className="relative flex-shrink-0">
                      <img
                        src={record.photo_urls[0]}
                        alt="缩略图"
                        className="w-20 h-20 rounded-xl object-cover"
                      />
                      {record.photo_urls.length > 1 && (
                        <span className="absolute -bottom-1 -right-1 bg-[#F8A4B8] text-white text-[10px] px-1.5 py-0.5 rounded-full">
                          +{record.photo_urls.length - 1}
                        </span>
                      )}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[#9B8A9E] text-xs mb-1">{formatDate(record.date, record.created_at)}</p>
                    <p className="text-[#4A3347] text-sm leading-relaxed">
                      {getPreview(record.text_content)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
