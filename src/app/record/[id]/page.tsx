'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { ExportPdfButton } from '@/lib/export-pdf';

interface Record {
  id: string;
  user_id: string;
  date: string;
  photo_urls: string[];
  text_content: string;
  created_at: string;
  updated_at: string | null;
}

interface Comment {
  id: string;
  record_id: string;
  user_id: string;
  content: string;
  created_at: string;
  nickname?: string;
}

export default function RecordDetailPage() {
  const { session, isLoading, isAuthenticated, user } = useAuth();
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const recordId = params.id as string;
  const fromFriend = searchParams.get('from') === 'friend';

  const [record, setRecord] = useState<Record | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loadingRecord, setLoadingRecord] = useState(true);
  const [submittingComment, setSubmittingComment] = useState(false);
  const [error, setError] = useState('');
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [recordOwnerNickname, setRecordOwnerNickname] = useState('');

  const isOwnRecord = record?.user_id === user?.id;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  const fetchRecord = useCallback(async () => {
    if (!session?.access_token || !recordId) return;
    try {
      const res = await fetch(`/api/records/${recordId}`, {
        headers: { 'x-session': session.access_token },
      });
      const json = await res.json();
      if (json.data) {
        setRecord(json.data);
        // If it's someone else's record, fetch their nickname
        if (json.data.user_id !== user?.id) {
          fetchNickname(json.data.user_id);
        }
      } else if (json.error) {
        setError(json.error);
      }
    } catch (err) {
      console.error('Failed to fetch record:', err);
    } finally {
      setLoadingRecord(false);
    }
  }, [session?.access_token, recordId, user?.id]);

  const fetchNickname = async (userId: string) => {
    if (!session?.access_token) return;
    try {
      const res = await fetch(`/api/profiles?id=${userId}`, {
        headers: { 'x-session': session.access_token },
      });
      const json = await res.json();
      if (json.data?.nickname) {
        setRecordOwnerNickname(json.data.nickname);
      }
    } catch {
      // ignore
    }
  };

  const fetchComments = useCallback(async () => {
    if (!session?.access_token || !recordId) return;
    try {
      const res = await fetch(`/api/comments?record_id=${recordId}`, {
        headers: { 'x-session': session.access_token },
      });
      const json = await res.json();
      if (json.data) {
        setComments(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch comments:', err);
    }
  }, [session?.access_token, recordId]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchRecord();
      fetchComments();
    }
  }, [isAuthenticated, fetchRecord, fetchComments]);

  const handleSubmitComment = async () => {
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    setError('');

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-session': session!.access_token,
        },
        body: JSON.stringify({
          record_id: recordId,
          content: commentText.trim(),
        }),
      });

      const json = await res.json();
      if (json.error) {
        setError(json.error);
        return;
      }

      setCommentText('');
      await fetchComments();
    } catch (err) {
      setError('留言失败');
      console.error(err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const formatDate = (dateStr: string, createdAt?: string) => {
    const d = new Date(dateStr + 'T00:00:00');
    const datePart = d.toLocaleDateString('zh-CN', {
      year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
    });
    if (createdAt) {
      const ct = new Date(createdAt);
      const hours = ct.getHours().toString().padStart(2, '0');
      const minutes = ct.getMinutes().toString().padStart(2, '0');
      return `${datePart} ${hours}:${minutes}`;
    }
    return datePart;
  };

  const formatTime = (isoStr: string) => {
    const date = new Date(isoStr);
    return date.toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isToday = record?.date === new Date().toLocaleDateString("sv-SE", { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  const photoUrls = record?.photo_urls || [];

  const handleBack = () => {
    if (fromFriend && record?.user_id) {
      router.push(`/friends/${record.user_id}`);
    } else {
      router.push('/');
    }
  };

  if (isLoading || loadingRecord) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FFF5F8' }}>
        <div className="text-sm" style={{ color: '#9B8A9E' }}>加载中...</div>
      </div>
    );
  }

  if (!record) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center" style={{ backgroundColor: '#FFF5F8' }}>
        <div className="text-4xl mb-3">🌸</div>
        <p className="text-sm" style={{ color: '#9B8A9E' }}>记录不存在</p>
        <button onClick={() => router.push('/')} className="mt-4 text-sm px-4 py-2 rounded-xl" style={{ backgroundColor: '#FDDCE6', color: '#E8758A' }}>
          返回首页
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FFF5F8' }}>
      {/* Header */}
      <header className="sticky top-0 z-10 backdrop-blur-sm" style={{ backgroundColor: 'rgba(255,245,248,0.9)' }}>
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={handleBack} className="flex items-center gap-1 text-sm transition-colors" style={{ color: '#E8758A' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            返回
          </button>
          <h1 className="text-sm font-medium" style={{ color: '#4A3347' }}>
            {isOwnRecord ? '记录详情' : `${recordOwnerNickname || '好友'}的日记`}
          </h1>
          <div className="flex items-center gap-2">
            {isOwnRecord && isToday && (
              <button
                onClick={() => router.push('/record/new')}
                className="text-sm transition-colors"
                style={{ color: '#E8758A' }}
              >
                编辑
              </button>
            )}
            <ExportPdfButton
              recordId={record.id}
              date={record.date}
              photoUrls={record.photo_urls || []}
              textContent={record.text_content || ''}
              nickname={recordOwnerNickname}
            />
          </div>
        </div>
      </header>

      <main id="record-detail-content" className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Record Detail Card */}
        <div className="rounded-2xl overflow-hidden shadow-sm" style={{ backgroundColor: '#FFFFFF' }}>
          {/* Photos - Gallery with dots indicator */}
          {photoUrls.length > 0 && (
            <div className="w-full relative">
              <div className="w-full relative" style={{ minHeight: '300px' }}>
                <Image
                  src={photoUrls[currentPhotoIndex]}
                  alt={`照片 ${currentPhotoIndex + 1}`}
                  width={600}
                  height={400}
                  className="w-full object-cover"
                  style={{ maxHeight: '400px' }}
                  unoptimized
                />
              </div>

              {/* Navigation arrows for multiple photos */}
              {photoUrls.length > 1 && (
                <>
                  {currentPhotoIndex > 0 && (
                    <button
                      onClick={() => setCurrentPhotoIndex(prev => prev - 1)}
                      className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-all duration-200"
                      style={{ backgroundColor: 'rgba(255,255,255,0.85)' }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A3347" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>
                  )}
                  {currentPhotoIndex < photoUrls.length - 1 && (
                    <button
                      onClick={() => setCurrentPhotoIndex(prev => prev + 1)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center shadow-md transition-all duration-200"
                      style={{ backgroundColor: 'rgba(255,255,255,0.85)' }}
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4A3347" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                  )}

                  {/* Dots indicator */}
                  <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {photoUrls.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentPhotoIndex(index)}
                        className="w-2 h-2 rounded-full transition-all duration-200"
                        style={{
                          backgroundColor: index === currentPhotoIndex ? '#FFFFFF' : 'rgba(255,255,255,0.5)',
                          transform: index === currentPhotoIndex ? 'scale(1.3)' : 'scale(1)',
                        }}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          <div className="p-4">
            {/* Date */}
            <div className="flex items-center gap-2 mb-3">
              <span className="text-sm">📅</span>
              <span className="text-xs" style={{ color: '#9B8A9E' }}>{formatDate(record.date, record.created_at)}</span>
            </div>

            {/* Text Content */}
            <p className="text-sm leading-relaxed whitespace-pre-wrap" style={{ color: '#4A3347' }}>
              {record.text_content}
            </p>
          </div>
        </div>

        {/* Comments Section */}
        <div id="comments-section" className="rounded-2xl p-4 shadow-sm" style={{ backgroundColor: '#FFFFFF' }}>
          <p className="text-sm font-medium mb-3" style={{ color: '#4A3347' }}>
            留言 ({comments.length})
          </p>

          {/* Comment Input */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="写一条留言..."
              className="flex-1 px-3 py-2 rounded-xl text-sm outline-none transition-all duration-200"
              style={{
                backgroundColor: '#FFF5F8',
                color: '#4A3347',
                border: '1px solid #FDDCE6',
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmitComment();
                }
              }}
              maxLength={500}
            />
            <button
              onClick={handleSubmitComment}
              disabled={submittingComment || !commentText.trim()}
              className="px-4 py-2 rounded-xl text-sm text-white transition-all duration-200 hover:shadow-sm disabled:opacity-50"
              style={{ backgroundColor: '#F8A4B8' }}
            >
              {submittingComment ? '...' : '发送'}
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="text-xs px-3 py-2 rounded-xl mb-3" style={{ backgroundColor: '#FDDCE6', color: '#E8758A' }}>
              {error}
            </div>
          )}

          {/* Comments List */}
          {comments.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-xs" style={{ color: '#9B8A9E' }}>还没有留言，来写第一条吧~</p>
            </div>
          ) : (
            <div className="space-y-3">
              {comments.map((comment) => (
                <div
                  key={comment.id}
                  className="rounded-xl p-3"
                  style={{ backgroundColor: '#FFF5F8' }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium" style={{ color: '#E8758A' }}>
                      {comment.user_id === user?.id ? '我' : (comment.nickname || comment.user_id.slice(0, 8) + '...')}
                    </span>
                    <span className="text-xs" style={{ color: '#9B8A9E' }}>
                      {formatTime(comment.created_at)}
                    </span>
                  </div>
                  <p className="text-sm" style={{ color: '#4A3347' }}>{comment.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
