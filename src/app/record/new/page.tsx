'use client';

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { compressImage } from '@/lib/image-compress';
import Image from 'next/image';

interface PhotoItem {
  url: string;
  path: string;
  preview: string;
}

interface ExistingRecord {
  id: string;
  date: string;
  photo_urls: string[];
  text_content: string;
}

export default function NewRecordPage() {
  const { session, isLoading, isAuthenticated } = useAuth();
  const router = useRouter();

  const today = new Date().toLocaleDateString("sv-SE", { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
  const [textContent, setTextContent] = useState('');
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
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
        const urls: string[] = Array.isArray(json.data.photo_urls) ? json.data.photo_urls : [];
        setPhotos(urls.map((url: string) => ({ url, path: '', preview: url })));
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
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remaining = 3 - photos.length;
    if (remaining <= 0) {
      setError('最多只能上传3张照片');
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remaining);
    setUploading(true);
    setError('');

    try {
      const newPhotos: PhotoItem[] = [];
      for (const file of filesToProcess) {
        // Preview
        const preview = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve(ev.target?.result as string);
          reader.readAsDataURL(file);
        });

        // Compress and upload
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
          continue;
        }

        newPhotos.push({
          url: json.data.url,
          path: json.data.path,
          preview,
        });
      }

      setPhotos((prev) => [...prev, ...newPhotos]);
    } catch (err) {
      setError('图片上传失败');
      console.error(err);
    } finally {
      setUploading(false);
      // Reset file input
      e.target.value = '';
    }
  };

  const handleRemovePhoto = async (index: number) => {
    const photo = photos[index];
    // Try to delete from storage if we have the path
    if (photo.path && session?.access_token) {
      try {
        await fetch(`/api/upload?path=${encodeURIComponent(photo.path)}`, {
          method: 'DELETE',
          headers: { 'x-session': session.access_token },
        });
      } catch {
        // Ignore delete errors
      }
    }
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (photos.length < 1) {
      setError('请至少上传1张照片');
      return;
    }
    if (textContent.length < 50) {
      setError('文字内容不足50字');
      return;
    }
    if (textContent.length > 200) {
      setError('文字内容超过200字');
      return;
    }

    setSaving(true);
    setError('');

    const photoUrls = photos.map((p) => p.url);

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
            photo_urls: photoUrls,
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
            photo_urls: photoUrls,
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
  const charColor = charCount < 50 ? '#E8758A' : charCount > 200 ? '#E8758A' : '#7EC8A0';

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
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-medium" style={{ color: '#4A3347' }}>今日照片</p>
            <span className="text-xs" style={{ color: '#9B8A9E' }}>{photos.length}/3</span>
          </div>

          {/* Photo Grid */}
          <div className="grid grid-cols-3 gap-2">
            {photos.map((photo, index) => (
              <div key={index} className="relative rounded-xl overflow-hidden aspect-square">
                <Image
                  src={photo.preview}
                  alt={`照片 ${index + 1}`}
                  width={200}
                  height={200}
                  className="w-full h-full object-cover"
                  unoptimized
                />
                {!uploading && (
                  <button
                    onClick={() => handleRemovePhoto(index)}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center shadow-sm transition-all duration-200"
                    style={{ backgroundColor: 'rgba(232,117,138,0.9)', color: '#FFFFFF' }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                )}
              </div>
            ))}

            {/* Add Photo Button */}
            {photos.length < 3 && (
              <label className="rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all duration-200 hover:shadow-sm aspect-square" style={{ borderColor: '#FDDCE6', backgroundColor: '#FFF5F8' }}>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handlePhotoSelect}
                  className="hidden"
                  disabled={uploading}
                  multiple
                />
                <div className="text-2xl mb-1">📷</div>
                <p className="text-xs" style={{ color: '#9B8A9E' }}>
                  {uploading ? '上传中...' : '添加'}
                </p>
              </label>
            )}
          </div>

          {uploading && (
            <div className="mt-2 text-center">
              <span className="text-xs" style={{ color: '#E8758A' }}>照片上传中...</span>
            </div>
          )}
        </div>

        {/* Text Input */}
        <div className="rounded-2xl p-4" style={{ backgroundColor: '#FFFFFF' }}>
          <p className="text-sm font-medium mb-3" style={{ color: '#4A3347' }}>今日感想</p>
          <textarea
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            placeholder="写下今天的小确幸...（50-200字）"
            rows={5}
            maxLength={200}
            className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-none transition-all duration-200"
            style={{
              backgroundColor: '#FFF5F8',
              color: '#4A3347',
              border: '1px solid #FDDCE6',
            }}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs" style={{ color: '#9B8A9E' }}>
              {charCount < 50 ? `还需${50 - charCount}字` : charCount > 200 ? `超出${charCount - 200}字` : '字数合适'}
            </span>
            <span className="text-xs font-medium" style={{ color: charColor }}>
              {charCount}/200
            </span>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="text-xs px-4 py-3 rounded-xl" style={{ backgroundColor: '#FDDCE6', color: '#E8758A' }}>
            {error}
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={saving || uploading || photos.length < 1 || charCount < 50 || charCount > 200}
          className="w-full py-3 rounded-2xl text-sm font-medium text-white transition-all duration-200 hover:shadow-md active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#F8A4B8' }}
        >
          {saving ? '保存中...' : '保存记录'}
        </button>
      </main>
    </div>
  );
}
