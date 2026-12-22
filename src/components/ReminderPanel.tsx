import { useState } from 'react';
import { Bell, CalendarPlus, X } from 'lucide-react';
import { buildReminderIcs } from '../reminder';

// An optional daily reminder. PeMA sends nothing itself: this makes a calendar event on the person's own
// device, and their calendar app reminds them. The chosen time is remembered only on this device.
export default function ReminderPanel({ onClose }: { onClose: () => void }) {
  const [time, setTime] = useState(() => {
    try { return localStorage.getItem('pema.reminderTime') || '08:00'; } catch { return '08:00'; }
  });
  const [note, setNote] = useState('');

  const addToCalendar = async () => {
    const ics = buildReminderIcs(time);
    if (!ics) { setNote('Please choose a time first.'); return; }
    try { localStorage.setItem('pema.reminderTime', time); } catch { /* storage is off: the reminder still works */ }
    const file = new File([ics], 'PeMA daily reminder.ics', { type: 'text/calendar' });
    try {
      // Phones: hand the event to the calendar through the share sheet
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'PeMA daily reminder' });
        setNote('Choose your calendar to add it.');
        return;
      }
    } catch (e: any) {
      if (e?.name === 'AbortError') return; // the person closed the share sheet
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    setNote('Saved. Open the file to add it to your calendar.');
  };

  return (
    <div className="px-4 pt-3 [@media(max-height:620px)]:pt-1">
      <div className="glass-panel rounded-2xl p-4 space-y-3 [@media(max-height:620px)]:p-3 [@media(max-height:620px)]:space-y-2 text-center">
        <div className="flex items-center gap-2 text-left">
          <Bell className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-[18px] text-stone-900">Daily reminder</h2>
          <button type="button" onClick={onClose} aria-label="Close daily reminder" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <p className="font-display text-[20px] text-amber-950">A gentle nudge, once a day</p>
        <p className="text-[14px] text-stone-600">Pick a time that suits you. PeMA adds a repeating event to your own calendar, and your calendar does the reminding.</p>

        <label className="block text-left text-[14px] text-stone-700">
          Remind me at
          <input
            type="time"
            value={time}
            onChange={e => { setTime(e.target.value); setNote(''); }}
            className="mt-1 w-full h-12 px-4 rounded-2xl bg-white/80 border border-orange-100 text-[16px] text-stone-800 focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
        </label>

        <button type="button" onClick={addToCalendar} className="futuristic-btn flex items-center justify-center gap-2 w-full h-12 rounded-2xl font-display text-[16px] text-white cursor-pointer">
          <CalendarPlus className="w-4 h-4" /> Add to my calendar
        </button>
        <p className="text-[13px] text-stone-600 empty:hidden" role="status">{note}</p>
        <p className="text-[12px] text-stone-500">Nothing leaves your device and PeMA sends no notifications. To stop the reminder, delete the event in your calendar.</p>
      </div>
    </div>
  );
}
