import React from 'react';
import { ArrowRight, AudioLines, Braces, ScanLine, Sparkles } from 'lucide-react';
import { Neural3DCore } from '../components/Neural3DCore';

interface LandingPageProps { onGetStarted: () => void; onExploreResearch: () => void }

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onExploreResearch }) => (
  <div className="studio-landing">
    <section className="studio-hero">
      <div className="studio-copy">
        <div className="studio-eyebrow"><span /> A SMARTER WAY TO PREPARE</div>
        <h1>Prepare with<br /><em>purpose.</em></h1>
        <p>Build the skills and confidence to make your next interview count.</p>
        <div className="studio-actions">
          <button onClick={onGetStarted} className="studio-primary">Start practicing <ArrowRight size={18} /></button>
          <button onClick={onExploreResearch} className="studio-secondary">Explore the intelligence <ArrowRight size={16} /></button>
        </div>
        <div className="studio-note"><span className="studio-note-icon"><Sparkles size={16} /></span><span>YOUR PERSONAL WORKSPACE<br /><strong>Thoughtful preparation, all in one place.</strong></span></div>
      </div>
      <div className="studio-stage" aria-label="Decorative three-dimensional neural engine">
        <div className="stage-grid" /><div className="stage-orbit orbit-one" /><div className="stage-orbit orbit-two" />
        <div className="stage-sculpture"><div className="sculpture-ring ring-a" /><div className="sculpture-ring ring-b" /><div className="sculpture-orb"><div className="stage-core"><Neural3DCore size={280} label="" /></div></div><div className="sculpture-satellite" /></div>
        <div className="stage-label label-top"><span>✳</span> INTERVIEW INTELLIGENCE</div>
        <div className="stage-label label-bottom"><span className="stage-dot" /> YOUR PRACTICE WORKSPACE <b>01 / 03</b></div>
        <div className="stage-coordinate">THINK CLEARLY<br />MOVE FORWARD ↗</div>
      </div>
    </section>
    <section className="studio-intro"><div><span>YOUR TOOLKIT / 01</span><h2>Practice for<br /><em>what’s next.</em></h2></div><p>One space to sharpen your thinking, find your voice, and show what you can do.</p></section>
    <section className="studio-features">
      {[{n:'01', icon:ScanLine, title:'Know your story', text:'Explore how your resume aligns with the role you want.', tag:'RESUME ANALYSIS'}, {n:'02', icon:Braces, title:'Think on your feet', text:'Build confidence through aptitude and coding challenges.', tag:'SKILL PRACTICE'}, {n:'03', icon:AudioLines, title:'Find your voice', text:'Practice behavioral answers and reflect on your progress.', tag:'VOICE INTERVIEW'}].map(({n,icon:Icon,title,text,tag}) => <article className="studio-feature" key={n}><div className="feature-top"><span>{n} / 03</span><Icon size={23}/></div><div className="feature-shape"><Icon size={34}/></div><div className="feature-tag">{tag}</div><h3>{title}</h3><p>{text}</p><button onClick={onGetStarted} aria-label={`Get started: ${title}`}><ArrowRight size={18}/></button></article>)}
    </section>
    <footer className="studio-footer"><span>INTERVIEWAI ©</span><span>MADE FOR WHAT’S NEXT ✳</span></footer>
  </div>
);
