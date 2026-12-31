import { X, User } from 'lucide-react';
import BlockPages from './Pages';

// About Drasta, read inside PeMA (owner, 31 Dec: going to bimuti.com lost your place in the app).
// Words from bimuti.com/about.html. Employer and company lines are left out: PeMA is never linked to any.
export default function AboutPanel({ onClose }: { onClose: () => void }) {
  const text = 'text-[13px] text-stone-700 leading-snug';
  const head = 'block font-display text-[15px] text-stone-900 mb-0.5';
  return (
    <div className="h-full px-4 pt-3 [@media(max-height:620px)]:pt-1">
      <div className="glass-panel h-full flex flex-col gap-2 rounded-2xl p-4 [@media(max-height:620px)]:p-3">
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-orange-600" />
          <h2 className="flex-1 font-display text-base text-stone-900">About Drasta</h2>
          <button type="button" onClick={onClose} aria-label="Close About Drasta" className="p-3 -m-2 rounded-full text-stone-500 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <BlockPages onDone={onClose} blocks={[
          <p key="name" className={text}><span className={head}>Dr Asta Ratna Prajapati (Drasta)</span><em>Drasta (द्रष्टा) is a Sanskrit, Hindi and Nepali word meaning "observer".</em></p>,
          <p key="roles" className={text}><strong>Pharmacist · Researcher · AI builder · Mindfulness guide</strong><br />23+ years making medicines safer, now working in AI for medicines and mind.</p>,
          <p key="med" className={text}><span className={head}>Meditation and influences</span>Trained primarily in Vipassana meditation, with wider practice across other meditation and mindfulness approaches, including those of Osho, Sadhguru, Eckhart Tolle, Ajahn Brahm, Jon Kabat-Zinn and Ram Dass. Together, they shape Drasta's thinking.</p>,
          <p key="a1" className={text}><span className={head}>Key achievements</span><strong>First mental health pharmacist in England</strong> awarded an NIHR Clinical Doctoral Research Fellowship funding: £350k+ (2018).</p>,
          <p key="a2" className={text}><strong>Lead author of 9 journal papers</strong> (10 in total), in Psychological Medicine, Bipolar Disorders, BMJ Open, Journal of Affective Disorders and others; 100+ citations (Google Scholar).</p>,
          <p key="a3" className={text}><strong>~£1 million</strong> projected savings: led a system-wide, multidisciplinary deprescribing programme (2024).</p>,
          <p key="a4" className={text}><strong>24% cut</strong> in high-dose antipsychotic prescribing (and 26% in antipsychotic combinations): led the quality improvement programme (2015-2016).</p>,
          <p key="a5" className={text}><strong>&gt;£500k saved</strong>: led a cost-improvement programme (2015-2018).</p>,
          <p key="a6" className={text}><strong>30+ staff</strong>: led a multi-site pharmacy service as a Senior and Consultant Pharmacist.</p>,
          <p key="now" className={text}><span className={head}>Leading now</span><strong>Founder, Bimuti</strong>: open-source apps. Medicines: MedMan (MedSwitch, PillPal, MedSwot). AI: RentUK, KillSwitch AI agent. Mind: PeMA.</p>,
          <p key="ai" className={text}><span className={head}>AI</span>AI trainer, evaluator and AI world builder (specs builder) for global AI platforms. Built an AI agent that guides prescribers through mental health medication switches. Trained in agentic AI, advanced prompt engineering and AI model mechanics (Vanderbilt University, NIHR, University of Colorado).</p>,
          <p key="res" className={text}><span className={head}>Research</span><strong>PhD in Pharmacy Practice</strong>, UEA (2022): led a 4-year NIHR research programme, delivered on time and within budget. Created C-MABQ (2022), a validated medication adherence tool for bipolar disorder.</p>,
          <p key="rec" className={text}><span className={head}>Recognition</span>College of Mental Health Pharmacy Research Award (2016) and international conference speaker. Peer reviewer for The Lancet eClinicalMedicine, BMJ Open, PLOS One and others.</p>,
          <p key="rec2" className={text}>Ex-member, NIHR Leadership Advisory Board, NIHR Reviewer Development Scheme and International Society for Medication Adherence (ESPACOMP) committee. Keynote speaker at conferences.</p>,
          <p key="why" className={text}><strong>Why Bimuti:</strong> clinical safety know-how meets mindful AI.</p>,
        ]} />
      </div>
    </div>
  );
}
