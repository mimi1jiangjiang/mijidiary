"use client";
import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface Record {
    id: string;
    user_id: string;
    date: string;
    photo_urls: string[];
    text_content: string;
    created_at: string;
    updated_at: string | null;
}

export default function HomePage() {
    const {
        user,
        session,
        isLoading,
        isAuthenticated,
        signOut
    } = useAuth();

    const [records, setRecords] = useState<Record[]>([]);
    const [loadingRecords, setLoadingRecords] = useState(true);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [nickname, setNickname] = useState("");
    const [editingNickname, setEditingNickname] = useState(false);
    const [nicknameInput, setNicknameInput] = useState("");
    const [savingNickname, setSavingNickname] = useState(false);
    const router = useRouter();

    const fetchRecords = useCallback(async () => {
        if (!session?.access_token)
            return;

        try {
            const res = await fetch("/api/records", {
                headers: {
                    "x-session": session.access_token
                }
            });

            const json = await res.json();

            if (json.data) {
                setRecords(json.data);
            }
        } catch (err) {
            console.error("Failed to fetch records:", err);
        } finally {
            setLoadingRecords(false);
        }
    }, [session?.access_token]);

    const fetchNickname = useCallback(async () => {
        if (!session?.access_token || !user)
            return;

        try {
            const res = await fetch(`/api/profiles?id=${user.id}`, {
                headers: {
                    "x-session": session.access_token
                }
            });

            const json = await res.json();

            if (json.data) {
                setNickname(json.data.nickname || "");
            }
        } catch (err) {
            console.error("Failed to fetch nickname:", err);
        }
    }, [session?.access_token, user]);

    const handleSaveNickname = async () => {
        if (!session?.access_token || !nicknameInput.trim())
            return;

        setSavingNickname(true);

        try {
            const res = await fetch("/api/profiles", {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "x-session": session.access_token
                },
                body: JSON.stringify({ nickname: nicknameInput.trim() })
            });

            const json = await res.json();

            if (json.data) {
                setNickname(json.data.nickname);
                setEditingNickname(false);
            }
        } catch (err) {
            console.error("Failed to save nickname:", err);
        } finally {
            setSavingNickname(false);
        }
    };

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push("/login");
            return;
        }

        if (isAuthenticated) {
            fetchRecords();
            fetchNickname();
        }
    }, [isLoading, isAuthenticated, router, fetchRecords, fetchNickname]);

    const handleSignOut = async () => {
        await signOut();
    };

    const formatDate = (dateStr: string, createdAt?: string) => {
        const d = new Date(dateStr + "T00:00:00");
        const year = d.getFullYear();
        const month = d.getMonth() + 1;
        const day = d.getDate();
        const weekDays = ["日", "一", "二", "三", "四", "五", "六"];
        const weekDay = weekDays[d.getDay()];
        const datePart = `${year}年${month}月${day}日 周${weekDay}`;
        if (createdAt) {
            const ct = new Date(createdAt);
            const hours = ct.getHours().toString().padStart(2, "0");
            const minutes = ct.getMinutes().toString().padStart(2, "0");
            return `${datePart} ${hours}:${minutes}`;
        }
        return datePart;
    };

    const today = new Date().toLocaleDateString("sv-SE", { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
    const hasTodayRecord = records.some(r => r.date === today);

    if (isLoading) {
        return (
            <div
                className="min-h-screen flex items-center justify-center"
                style={{
                    backgroundColor: "#FFF5F8"
                }}>
                <div
                    className="text-sm"
                    style={{
                        color: "#9B8A9E"
                    }}>加载中...</div>
            </div>
        );
    }

    return (
        <div
            className="min-h-screen"
            style={{
                backgroundColor: "#FFF5F8"
            }}>
            {}
            <header
                className="sticky top-0 z-10 backdrop-blur-sm"
                style={{
                    backgroundColor: "rgba(255,245,248,0.9)"
                }}>
                <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <h1
                            className="text-lg font-semibold"
                            style={{
                                color: "#4A3347",
                                fontFamily: "DOUYINSANSBOLD-GB"
                            }}>咪记</h1>
                        {editingNickname ? <div className="flex items-center gap-1">
                            <input
                                type="text"
                                value={nicknameInput}
                                onChange={(e) => setNicknameInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter")
                                        handleSaveNickname();
                                    if (e.key === "Escape")
                                        setEditingNickname(false);
                                }}
                                maxLength={20}
                                autoFocus
                                placeholder="输入昵称"
                                className="text-xs px-2 py-1 rounded-lg border outline-none w-24"
                                style={{
                                    borderColor: "#F8A4B8",
                                    color: "#4A3347",
                                    backgroundColor: "#FFFFFF"
                                }} />
                            <button
                                onClick={handleSaveNickname}
                                disabled={savingNickname || !nicknameInput.trim()}
                                className="text-xs px-2 py-1 rounded-lg text-white"
                                style={{
                                    backgroundColor: savingNickname || !nicknameInput.trim() ? "#FDDCE6" : "#F8A4B8"
                                }}>
                                {savingNickname ? "..." : "OK"}
                            </button>
                        </div> : <button
                            onClick={() => {
                                setNicknameInput(nickname);
                                setEditingNickname(true);
                            }}
                            className="text-xs px-2 py-1 rounded-lg transition-all duration-200 hover:shadow-sm flex items-center gap-0.5"
                            style={{
                                backgroundColor: "#FDDCE6",
                                color: "#E8758A"
                            }}>
                            <span>{nickname || "设置昵称"}</span>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                            </svg>
                        </button>}
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => router.push('/friends')}
                            className="text-xs px-3 py-1.5 rounded-lg transition-all duration-200 hover:shadow-sm flex items-center gap-1"
                            style={{
                                backgroundColor: "#FDDCE6",
                                color: "#E8758A"
                            }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                            好友
                        </button>
                        <button
                            onClick={() => setShowLogoutConfirm(true)}
                            className="text-xs px-3 py-1.5 rounded-lg transition-all duration-200 hover:shadow-sm"
                            style={{
                                backgroundColor: "#FDDCE6",
                                color: "#E8758A"
                            }}>登出
                                        </button>
                    </div>
                </div>
            </header>
            <main className="max-w-lg mx-auto px-4 py-4 pb-24">
                {}
                {hasTodayRecord
                    ? <button
                        onClick={() => {
                            const todayRecord = records.find(r => r.date === today);
                            if (todayRecord) router.push(`/record/${todayRecord.id}`);
                        }}
                        className="w-full py-3 rounded-2xl text-sm font-medium transition-all duration-200 hover:shadow-md active:scale-[0.98] mb-4"
                        style={{ backgroundColor: "#FDDCE6", color: "#E8758A" }}
                    >查看今天的记录</button>
                    : <button
                        onClick={() => router.push("/record/new")}
                        className="w-full py-3 rounded-2xl text-sm font-medium text-white transition-all duration-200 hover:shadow-md active:scale-[0.98] mb-4"
                        style={{ backgroundColor: "#F8A4B8" }}
                    >记录今天的美好时光</button>
                }
                {}
                <button
                    onClick={() => router.push("/record/new")}
                    className="fixed bottom-6 right-6 w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all duration-200 hover:shadow-xl active:scale-[0.95] z-20"
                    style={{ backgroundColor: "#F8A4B8" }}
                >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 5v14" />
                        <path d="M5 12h14" />
                    </svg>
                </button>
                {}
                {loadingRecords ? <div className="flex items-center justify-center py-20">
                    <div
                        className="text-sm"
                        style={{
                            color: "#9B8A9E"
                        }}>加载记录中...</div>
                </div> : records.length === 0 ? <div className="flex flex-col items-center justify-center py-20">
                    <div
                        className="text-5xl mb-4 animate-bounce"
                        style={{
                            animationDuration: "2s"
                        }}>🌸</div>
                    <p
                        className="text-sm font-medium mb-1"
                        style={{
                            color: "#4A3347"
                        }}>还没有记录哦</p>
                    <p
                        className="text-xs"
                        style={{
                            color: "#9B8A9E"
                        }}>点击上方按钮，记录今天的小确幸吧</p>
                </div> : <div className="space-y-3">
                    {records.map(record => <button
                        key={record.id}
                        onClick={() => router.push(`/record/${record.id}`)}
                        className="w-full rounded-2xl p-4 shadow-sm transition-all duration-200 hover:shadow-md active:scale-[0.98] text-left"
                        style={{
                            backgroundColor: "#FFFFFF"
                        }}>
                        <div className="flex gap-3">
                            {record.photo_urls && record.photo_urls.length > 0 ? <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 relative">
                                <Image
                                    src={record.photo_urls[0]}
                                    alt=""
                                    width={80}
                                    height={80}
                                    className="w-full h-full object-cover"
                                    unoptimized />
                                {record.photo_urls.length > 1 && <div className="absolute bottom-1 right-1 bg-black/50 text-white text-[10px] px-1.5 py-0.5 rounded-full">
                                    +{record.photo_urls.length - 1}
                                </div>}
                            </div> : <div className="w-20 h-20 rounded-xl flex-shrink-0 flex items-center justify-center"
                                style={{
                                    backgroundColor: "#FDDCE6"
                                }}>
                                <span className="text-2xl">📝</span>
                            </div>}
                            <div className="flex-1 min-w-0">
                                <p
                                    className="text-xs mb-1"
                                    style={{
                                        color: "#9B8A9E"
                                    }}>
                                    {formatDate(record.date, record.created_at)}
                                </p>
                                <p
                                    className="text-sm leading-relaxed line-clamp-2"
                                    style={{
                                        color: "#4A3347"
                                    }}>
                                    {record.text_content.length > 30 ? record.text_content.slice(0, 30) + "..." : record.text_content}
                                </p>
                            </div>
                        </div>
                    </button>)}
                </div>}
            </main>
            {}
            {showLogoutConfirm && <div
                className="fixed inset-0 z-50 flex items-center justify-center px-4"
                style={{
                    backgroundColor: "rgba(74,51,71,0.3)"
                }}>
                <div
                    className="rounded-2xl p-6 w-full max-w-xs shadow-lg"
                    style={{
                        backgroundColor: "#FFFFFF"
                    }}>
                    <p
                        className="text-sm font-medium mb-1 text-center"
                        style={{
                            color: "#4A3347"
                        }}>确认登出</p>
                    <p
                        className="text-xs mb-5 text-center"
                        style={{
                            color: "#9B8A9E"
                        }}>登出后需要重新登录才能查看日记</p>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setShowLogoutConfirm(false)}
                            className="flex-1 py-2 rounded-xl text-sm transition-all duration-200"
                            style={{
                                backgroundColor: "#FDDCE6",
                                color: "#4A3347"
                            }}>取消
                                          </button>
                        <button
                            onClick={handleSignOut}
                            className="flex-1 py-2 rounded-xl text-sm text-white transition-all duration-200"
                            style={{
                                backgroundColor: "#E8758A"
                            }}>登出
                                          </button>
                    </div>
                </div>
            </div>}
        </div>
    );
}