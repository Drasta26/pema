import { useRef, useState } from 'react';
import { ShieldCheck, X, Download, Trash2, Upload, ChevronLeft } from 'lucide-react';
import PrivacyNotice from './PrivacyNotice';

// Shows where the user's data lives, and lets them export it or delete all of it.
export default function YourDataPanel({ historyCount, onExport, onRestore, onDeleteAll, onClose }: {
  historyCount: number;
  onExport: () => void;
  // Returns a short message for the person: how many sessions came back, or why the file was refused
  onRestore: (fileText: string) => string;
  onDeleteAll: () => void;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [restoreMsg, setRestoreMsg] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);

  const restoreFrom = async (file: File | undefined) => {
    if (!file) return;
    setRestoreMsg(file.size > 2 * 1024 * 1024 ? 'That file is too large to be a PeMA history file.' : onRestore(await file.text()));
    if (fileInput.current) fileInput.current.value = '';
  };

  if (showPrivacy) {
    return (
      <div className="h-full px-4 pt-3 [@media(max-height:620px)]:pt-1">
        <div className="glass-panel h-full flex flex-col gap-2 rounded-2xl p-4 [@media(max-height:620px)]:p-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setShowPrivacy(false)} aria-label="Back to Privacy by design" className="p-3 -m-3 rounded-full text-stone-500 cursor-pointer"><ChevronLeft className="w-4 h-4" /></button>
            <h2 className="flex-1 font-display text-base text-stone-900">Privacy notice</h2>
            <button type="button" onClick={onClose} aria-label="Close privacy notice" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <PrivacyNotice onDone={() => setShowPrivacy(false)} />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pt-3">
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-base leading-tight text-stone-900">Privacy by design
            <span className="block font-sans text-[15.6px] font-normal text-stone-500">Your app. Your data. Your choice.</span>
          </h2>
          <button type="button" onClick={onClose} aria-label="Close Privacy by design" className="p-3 -m-2 rounded-full text-stone-500 hover:text-stone-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs text-stone-700 leading-relaxed ${confirming ? '[@media(max-height:620px)]:hidden' : ''}`}>
          Your history is stored only on this device. There are no accounts and no tracking. To personalise a session, your check-in passes through PeMA's relay to Anthropic's AI, which chooses lines Drasta has already recorded. PeMA never stores or logs your check-in.{' '}
          <button type="button" onClick={() => setShowPrivacy(true)} className="py-3 -my-3 underline underline-offset-2 text-orange-800 cursor-pointer">Read the privacy notice</button>
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExport}
            disabled={historyCount === 0}
            className="flex items-center gap-1.5 text-xs px-3.5 min-h-10 rounded-full border border-orange-200 text-orange-700 hover:bg-orange-50 cursor-pointer disabled:opacity-50 disabled:cursor-default"
          >
            <Download className="w-3.5 h-3.5" /> Export history ({historyCount})
          </button>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            className="flex items-center gap-1.5 text-xs px-3.5 min-h-10 rounded-full border border-orange-200 text-orange-700 hover:bg-orange-50 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Restore from file
          </button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="hidden" aria-label="Choose a PeMA history file" onChange={e => restoreFrom(e.target.files?.[0])} />
          <button
            type="button"
            onClick={() => (confirming ? (onDeleteAll(), setConfirming(false)) : setConfirming(true))}
            className={`flex items-center gap-1.5 text-xs px-3.5 min-h-10 rounded-full border cursor-pointer ${
              confirming ? 'bg-red-50 border-red-300 text-red-700' : 'border-red-200 text-red-700 hover:bg-red-50'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" /> {confirming ? 'Tap again to delete everything' : 'Delete all my data'}
          </button>
        </div>
        {restoreMsg && <p className="text-[13px] text-stone-700" role="status">{restoreMsg}</p>}
        {confirming && (
          <p className="text-[13px] text-stone-600">
            This removes your history and settings from this device. It can’t be undone.{' '}
            <button type="button" onClick={() => setConfirming(false)} className="py-3 -my-3 px-1 underline cursor-pointer">Cancel</button>
          </p>
        )}
      </div>
    </div>
  );
}
