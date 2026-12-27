import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { getStoredFirebaseConfig, type FirebaseRuntimeConfig } from '@/services/firebase';

interface SyncSettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export const SyncSettingsModal: React.FC<SyncSettingsModalProps> = ({ open, onClose }) => {
  const {
    user,
    firebaseReady,
    syncStatus,
    syncError,
    lastSyncedAt,
    cases,
    cards,
    medCards,
    signInGoogle,
    signOutUser,
    configureFirebase,
    disconnectFirebaseConfig,
    forceSyncNow,
  } = useApp();

  const [configText, setConfigText] = useState('');
  const [parseError, setParseError] = useState<string | null>(null);
  const [showConfigForm, setShowConfigForm] = useState(!firebaseReady);

  if (!open) return null;

  const activeConfig = getStoredFirebaseConfig();

  const extractField = (raw: string, key: string): string => {
    const re = new RegExp(`["']?${key}["']?\\s*:\\s*["']([^"']+)["']`);
    const match = raw.match(re);
    return match ? match[1].trim() : '';
  };

  const handleSaveConfig = async () => {
    setParseError(null);
    const trimmed = configText.trim();
    if (!trimmed) {
      setParseError('Hãy dán đoạn mã firebaseConfig từ Firebase Console.');
      return;
    }

    // Extract fields directly so pasting the FULL Firebase SDK snippet (with imports, comments, initializeApp...) works seamlessly
    const extracted: Partial<FirebaseRuntimeConfig> = {
      apiKey: extractField(trimmed, 'apiKey'),
      authDomain: extractField(trimmed, 'authDomain'),
      projectId: extractField(trimmed, 'projectId'),
      storageBucket: extractField(trimmed, 'storageBucket'),
      messagingSenderId: extractField(trimmed, 'messagingSenderId'),
      appId: extractField(trimmed, 'appId'),
      measurementId: extractField(trimmed, 'measurementId'),
    };

    if (!extracted.apiKey || !extracted.authDomain || !extracted.projectId || !extracted.appId) {
      setParseError(
        'Không tìm thấy đủ 4 trường bắt buộc (apiKey, authDomain, projectId, appId). Hãy copy nguyên khối firebaseConfig trong Firebase Console → Project Settings.'
      );
      return;
    }

    await configureFirebase(extracted as FirebaseRuntimeConfig);
    setConfigText('');
    setShowConfigForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-night-900 border-t sm:border border-slate-200 dark:border-slate-800 p-5 pb-safe shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Đồng Bộ Bền Vững 3 Năm (Firestore)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tránh lỗi Safari iOS xóa dữ liệu sau 7 ngày · Đồng bộ iPhone / iPad / Laptop
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-night-800 flex items-center justify-center text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Privacy Guarantee */}
        <div className="mb-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex gap-2.5">
          <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
          <div className="text-xs leading-relaxed text-emerald-900 dark:text-emerald-200">
            <span className="font-bold">Cam kết ẩn danh tuyệt đối:</span> Chỉ nhật ký đã xóa Họ tên / Năm sinh / ID, câu hỏi vấn đáp và lịch FSRS được đồng bộ lên Firestore riêng của bạn.
          </div>
        </div>

        {firebaseReady ? (
          <div className="space-y-3">
            {user ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-night-850 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <CheckCircle2
                        className={`w-4 h-4 ${
                          syncStatus === 'error'
                            ? 'text-rose-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                      <span
                        className={
                          syncStatus === 'error'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {syncStatus === 'error'
                          ? 'Đã đăng nhập nhưng Firestore báo lỗi (xem bên dưới)'
                          : syncStatus === 'syncing'
                            ? 'Đang đồng bộ với Firestore...'
                            : 'Đang đồng bộ thời gian thực'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white truncate">
                      {user.displayName || 'Bác sĩ Nội trú'}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {user.email}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Dữ liệu hiện có: <strong>{cases.length}</strong> ca ·{' '}
                      <strong>{cards.length}</strong> thẻ vấn đáp ·{' '}
                      <strong>{medCards.length}</strong> thẻ thuốc
                      {lastSyncedAt
                        ? ` · Đồng bộ lúc ${new Date(lastSyncedAt).toLocaleTimeString('vi-VN')}`
                        : ''}
                    </p>
                  </div>
                  {user.photoURL && (
                    <img
                      src={user.photoURL}
                      alt="Avatar"
                      className="w-11 h-11 rounded-full border border-slate-200 dark:border-slate-700"
                    />
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={forceSyncNow}
                    disabled={syncStatus === 'syncing'}
                    className="flex items-center justify-center gap-1.5 h-11 rounded-xl bg-teal-600 text-white text-xs font-bold active:scale-[0.98] transition disabled:opacity-60"
                  >
                    <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                    Đồng bộ ngay
                  </button>
                  <button
                    type="button"
                    onClick={signOutUser}
                    className="flex items-center justify-center gap-1.5 h-11 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold active:scale-[0.98] transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Đăng xuất
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={signInGoogle}
                className="w-full h-12 rounded-2xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold text-sm flex items-center justify-center gap-2.5 shadow-md active:scale-[0.98] transition"
              >
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white text-slate-900 text-xs font-black">
                  G
                </span>
                Đăng nhập Google 1 chạm để đồng bộ
              </button>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setShowConfigForm((v) => !v)}
                className="text-xs font-medium text-sky-600 dark:text-sky-400 underline"
              >
                {showConfigForm ? 'Ẩn cấu hình Firebase' : 'Đổi Firebase Config'}
              </button>
              <button
                type="button"
                onClick={disconnectFirebaseConfig}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Xóa config cục bộ
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 mb-3 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
            Hiện ứng dụng đang chạy ở chế độ <strong>Lưu Cục Bộ (Local-first)</strong>. Để bật đồng bộ 3 năm qua Google & Firestore, hãy điền <code>.env.local</code> hoặc dán Firebase Web Config bên dưới.
          </div>
        )}

        {syncError && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
            {syncError}
          </div>
        )}

        {showConfigForm && (
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            {activeConfig && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                Đang dùng: {activeConfig.projectId} · key:{' '}
                {activeConfig.apiKey.slice(0, 8)}…{activeConfig.apiKey.slice(-4)}
              </p>
            )}
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
              <KeyRound className="w-3.5 h-3.5 text-teal-500" />
              Dán nguyên đoạn code Firebase Config (copy thẳng từ Firebase Console)
            </label>
            <textarea
              rows={5}
              value={configText}
              onChange={(e) => setConfigText(e.target.value)}
              placeholder={`{\n  "apiKey": "...",\n  "authDomain": "your-app.firebaseapp.com",\n  "projectId": "your-app",\n  "appId": "..."\n}`}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-night-950 px-3 py-2.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {parseError && <p className="text-xs text-rose-500">{parseError}</p>}
            <button
              type="button"
              onClick={handleSaveConfig}
              className="w-full h-11 rounded-xl bg-teal-600 text-white text-sm font-bold active:scale-[0.98] transition"
            >
              Lưu cấu hình Firebase
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
