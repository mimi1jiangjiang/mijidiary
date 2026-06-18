'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { compressImage } from '@/lib/image-compress';
import Image from 'next/image';

interface ExistingRecord {
  id: string;
  date: string;
  photo_url: string | null;
  text_content: string;
}

export default function NewRecordPage() {
  const { session, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  const today = new Date().toISOString().split('T')[0];
  const [textContent, setTextContent] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoPath, setPhotoPath] = useState<string | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [existingRecord, setExistingRecord] = useState<ExistingRecord | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  const checkTodayRecord = useCallback(async () => {
    if (!session?.access_token) return;
    try {
      const res = await fetch(`/api/records?date=${today}`, {
        headers: { 'x-session': session.access_token },
      });
      const json = await res.json();
      if (json.data) {
        setExistingRecord(json.data);
        setTextContent(json.data.text_content);
        setPhotoUrl(json.data.photo_url);
        if (json.data.photo_url) {
          setPhotoPreview(json.data.photo_url);
        }
      }
    } catch (err) {
      console.error('Failed to check record:', err);
    }
  }, [session?.access_token, today]);

  useEffect(() => {
    if (isAuthenticated) {
      checkTodayRecord();
    }
  }, [isAuthenticated, checkTodayRecord]);

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Preview
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    // Compress and upload
    setUploading(true);
    setError('');
    try {
      const compressed = await compressImage(file, 1200, 0.8);
      const formData = new FormData();
      formData.append('file', compressed);

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: { 'x-session': session!.access_token },
        body: formData,
      });

      const json = await res.json();
      if (json.error) {
        setError(json.error);
        return;
      }
      setPhotoUrl(json.data.url);
      setPhotoPath(json.data.path);
    } catch (err) {
      setError('图片上传失败');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    setPhotoUrl(null);
    setPhotoPath(null);
    setPhotoPreview(null);
  };

  const handleSave = async () => {
    if (textContent.length < 50) {
      setError('文字内容不足50字');
      return;
    }
    if (textContent.length > 100) {
      setError('文字内容超过100字');
      return;
    }

    setSaving(true);
    setError('');

    try {
      if (existingRecord) {
        // Update
        const res = await fetch('/api/records', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-session': session!.access_token,
          },
          body: JSON.stringify({
            id: existingRecord.id,
            photo_url: photoUrl,
            text_content: textContent,
          }),
        });
        const json = await res.json();
        if (json.error) {
          setError(json.error);
          return;
        }
        router.push(`/record/${existingRecord.id}`);
      } else {
        // Create
        const res = await fetch('/api/records', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-session': session!.access_token,
          },
          body: JSON.stringify({
            date: today,
            photo_url: photoUrl,
            text_content: textContent,
          }),
        });
        const json = await res.json();
        if (json.error) {
          setError(json.error);
          return;
        }
        router.push(`/record/${json.data.id}`);
      }
    } catch (err) {
      setError('保存失败');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const charCount = textContent.length;
  const charColor = charCount < 50 ? '#E8758A' : charCount > 100 ? '#E8758A' : '#7EC8A0';

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#FFF5F8' }}>
        <div className="text-sm" style={{ color: '#9B8A9E' }}>加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#FFF5F8' }}>
      {/* Header */}
      <header className="sticky top-0 z-10 backdrop-blur-sm" style={{ backgroundColor: 'rgba(255,245,248,0.9)' }}>
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <button onClick={() => router.back()} className="flex items-center gap-1 text-sm transition-colors" style={{ color: '#E8758A' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
            返回
          </button>
          <h1 className="text-sm font-medium" style={{ color: '#4A3347' }}>
            {existingRecord ? '编辑记录' : '新记录'}
          </h1>
          <div className="w-12" />
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 py-4 space-y-4">
        {/* Date Display */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: '#FFFFFF' }}>
          <div className="flex items-center gap-2">
            <span className="text-lg">📅</span>
            <span className="text-sm font-medium" style={{ color: '#4A3347' }}>
              {new Date(today + 'T00:00:00').toLocaleDateString('zh-CN', {
                year: 'numeric', month: 'long', day: 'numeric', weekday: 'long'
              })}
            </span>
          </div>
        </div>

        {/* Photo Upload */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: '#FFFFFF' }}>
          <p className="text-sm font-medium mb-3" style={{ color: '#4A3347' }}>今日照片</p>
          {photoPreview ? (
            <div className="relative rounded-xl overflow-hidden">
              <Image
                src={photoPreview}
                alt="照片预览"
                width={600}
                height={400}
                className="w-full object-cover rounded-xl"
                style={{ maxHeight: '300px' }}
                unoptimized
              />
              {!uploading && (
                <button
                  onClick={handleRemovePhoto}
                  className="absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center shadow-md transition-all duration-200"
                  style={{ backgroundColor: 'rgba(232,117,138,0.9)', color: '#FFFFFF' }}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              )}
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center rounded-xl" style={{ backgroundColor: 'rgba(255,255,255,0.7)' }}>
                  <span className="text-xs" style={{ color: '#E8758A' }}>上传中...</span>
                </div>
              )}
            </div>
          ) : (
            <label className="block rounded-xl border-2 border-dashed p-8 text-center cursor-pointer transition-all duration-200 hover:shadow-sm" style={{ borderColor: '#FDDCE6', backgroundColor: '#FFF5F8' }}>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handlePhotoSelect}
                className="hidden"
                disabled={uploading}
              />
              <div className="text-3xl mb-2">📷</div>
              <p className="text-sm" style={{ color: '#9B8A9E' }}>
                {uploading ? '上传中...' : '点击上传照片'}
              </p>
              <p className="text-xs mt-1" style={{ color: '#9B8A9E' }}>支持 JPG、PNG、WebP、GIF</p>
            </label>
          )}
        </div>

        {/* Text Input */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: '#FFFFFF' }}>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium" style={{ color: '#4A3347' }}>今日心情</p>
            <span className="text-xs font-medium" style={{ color: charColor }}>
              {charCount}/100
            </span>
          </div>
          <textarea
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            placeholder="写下今天的感受吧，50-100字..."
            rows={4}
            className="w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all duration-200 resize-none focus:ring-2"
            style={{
              backgroundColor: '#FFF5F8',
              color: '#4A3347',
              border: '1px solid #FDDCE6',
            }}
            maxLength={200}
          />
          {charCount > 0 && charCount < 50 && (
            <p className="text-xs mt-1.5" style={{ color: '#E8758A' }}>还需要写 {50 - charCount} 个字哦</p>
          )}
          {charCount > 100 && (
            <p className="text-xs mt-1.5" style={{ color: '#E8758A' }}>已超过100字，请精简一下</p>
          )}
          {charCount >= 50 && charCount <= 100 && (
            <p className="text-xs mt-1.5" style={{ color: '#7EC8A0' }}>字数正好，继续写吧~</p>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="text-sm px-3 py-2 rounded-xl" style={{ backgroundColor: '#FDDCE6', color: '#E8758A' }}>
            {error}
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving || uploading || charCount < 50 || charCount > 100}
          className="w-full py-3 rounded-2xl text-sm font-medium text-white transition-all duration-200 hover:shadow-md active:scale-[0.98] disabled:opacity-50"
          style={{ backgroundColor: '#F8A4B8' }}
        >
          {saving ? '保存中...' : existingRecord ? '更新记录' : '保存记录'}
        </button>
      </main>
    </div>
  );
}
