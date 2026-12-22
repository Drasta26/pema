export type EmotionalState =
  | 'Anxious / Overthinking'
  | 'Stressed / Overwhelmed'
  | 'Sad / Low mood'
  | 'Angry / Irritated'
  | 'Restless / Distracted'
  | 'Neutral / Balanced'
  | 'Tired / Burnout'
  | 'Happy / Joyful'
  | 'Euphoric / High-Energy'
  | 'Calm / Content'
  | 'Emotionally numb / Disconnected'
  | 'Breath Meditation'
  | 'Breath Scanning Meditation';

export type FeedbackType = 'distracted' | 'anxiety_increased' | 'feeling_better' | 'freeform';

export interface BreathPacing {
  inhale: number; // seconds
  hold1: number;  // seconds
  exhale: number; // seconds
  hold2: number;  // seconds
  type: 'box' | 'extended' | 'cooling' | 'counting' | 'gentle' | 'none';
}

// One line in Drasta's voice (a saved clip on the relay) and the silence after it, in seconds
export interface VoiceClip {
  id: string | null;
  pause: number;
}

export interface SessionVoice {
  intro: VoiceClip[];
  steps: VoiceClip[][];
  exit: VoiceClip[];
}

export interface MeditationSession {
  id: string;
  state: EmotionalState;
  techniqueName: string;
  stateReflection: string;
  purpose: string;
  steps: string[];
  durationText: string;
  breathPacing: BreathPacing;
  exitInstructions: string;
  // A fixed practice started from Practise (Om, humming breath, sleep wind-down): no feeling was chosen,
  // so none is saved, and the practice is not swapped mid-way
  fixed?: boolean;
  // Drasta's voice for this session (audio clips from the relay); absent for on-device sessions
  voice?: SessionVoice;
  // Low mood with no sign of risk: the session shows a quiet link to the helplines at the top
  supportLink?: boolean;
  // Metadata for optional enhancements
  enhancements?: {
    journalingPrompts: string[];
    habitRoutine: string[];
    sleepWindDown: string[];
    breathworkProgression: string[];
  };
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
