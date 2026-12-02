"use client";

import { useEffect, useRef, useState } from "react";
import Card3D from "./Card3D";
import { ModeToggle } from "./client";
import { Icon, Logo } from "./ui";

// Opening an account: the trust-heavy first five minutes, simulated. Details (a sample
// applicant, read-only: nothing anyone types is taken or kept), the kind of ID, an ID scan
// (front, then back), a selfie check, the checks running, and the card arriving in 3D.
// The scan and the selfie are animations of a sample ID and a drawn face: this preview never
// turns on a camera, and says so. Every step says it's a preview.

const APPLICANT = [
  ["Full name", "Alex Rivera"],
  ["Email", "alex.rivera@example.com"],
  ["Mobile", "(555) 010-4821"],
  ["Date of birth", "April 18, 1992"],
  ["Home address", "1200 Larkspur Lane, Apt 4B, Santa Clarita, CA 91350"],
];
const IDS = [
  { id: "license", name: "Driver’s license", sub: "Front and back" },
  { id: "state", name: "State ID card", sub: "Front and back" },
  { id: "passport", name: "Passport", sub: "The photo page" },
];
const CHECKS = ["Your ID is genuine", "Your selfie matches your ID", "Your address is confirmed", "Your account is open"];
const STEPS = ["details", "id", "scan", "selfie", "checks"];

const SampleId = ({ side }) => (
  <div className={`tl-id tl-id-${side}`} aria-hidden="true">
    {side === "front" ? (
      <>
        <span className="tl-id-head">IDENTIFICATION · SAMPLE</span>
        <span className="tl-id-photo"><Icon name="user" size={46} /></span>
        <span className="tl-id-lines"><b>RIVERA, ALEX</b><i>DOB 04/18/1992</i><i>EXP 04/18/2031</i><i>ID 000 000 000</i></span>
        <span className="tl-id-stamp">NOT A REAL ID</span>
      </>
    ) : (
      <>
        <span className="tl-id-bars" />
        <span className="tl-id-lines"><i>SAMPLE · NOT A REAL ID</i></span>
      </>
    )}
  </div>
);

export default function Open() {
  const [step, setStep] = useState("welcome");
  const [idType, setIdType] = useState("license");
  const [scan, setScan] = useState("front-find");     // front-find → front-hold → front-done → back-find → back-hold → done
  const [selfie, setSelfie] = useState(0);            // 0..3: prompts, 3 = done
  const [checks, setChecks] = useState(0);
  const head = useRef(null);

  useEffect(() => { head.current?.focus({ preventScroll: true }); }, [step]);

  // the scan's beats (a passport has one side)
  useEffect(() => {
    if (step !== "scan") return;
    const next = { "front-find": "front-hold", "front-hold": "front-done", "front-done": idType === "passport" ? "done" : "back-find", "back-find": "back-hold", "back-hold": "done" }[scan];
    if (!next) return;
    const t = setTimeout(() => setScan(next), { "front-find": 900, "front-hold": 1300, "front-done": 900, "back-find": 1000, "back-hold": 1300 }[scan]);
    return () => clearTimeout(t);
  }, [step, scan, idType]);
  useEffect(() => {
    if (step !== "selfie" || selfie >= 3) return;
    const t = setTimeout(() => setSelfie((v) => v + 1), 1100);
    return () => clearTimeout(t);
  }, [step, selfie]);
  useEffect(() => {
    if (step !== "checks") return;
    if (checks >= CHECKS.length) { const t = setTimeout(() => setStep("ready"), 700); return () => clearTimeout(t); }
    const t = setTimeout(() => setChecks((v) => v + 1), 750);
    return () => clearTimeout(t);
  }, [step, checks]);

  const go = (s) => { if (s === "scan") setScan("front-find"); if (s === "selfie") setSelfie(0); if (s === "checks") setChecks(0); setStep(s); };
  const at = STEPS.indexOf(step);
  const scanSide = scan.startsWith("back") || (scan === "done" && idType !== "passport") ? "back" : "front";
  const scanMsg = { "front-find": "Fit the front of your ID in the frame", "front-hold": "Hold still…", "front-done": "Front captured", "back-find": "Now turn it over", "back-hold": "Hold still…", done: idType === "passport" ? "Photo page captured" : "Both sides captured" }[scan];
  const selfieMsg = ["Look straight at the camera", "Turn your head slightly left", "Now slightly right", "That’s you"][selfie];

  return (
    <div className="tl-app-page">
      <div className="tl-app tl-open">
        <header className="tl-app-bar">
          <a href="/build/tessel/" className="tl-app-home" aria-label="Tessel home"><Logo size={22} /></a>
          <div className="tl-app-bar-end"><span className="tl-preview-pill">Preview</span><ModeToggle /></div>
        </header>
        <main id="main" className="tl-app-main" tabIndex={-1}>
          <div className="tl-screen">
            {at >= 0 && (
              <div className="tl-flow-bar">
                <button type="button" className="tl-icon-btn" onClick={() => go(at === 0 ? "welcome" : STEPS[at - 1])} aria-label="Back"><Icon name="chevL" /></button>
                <ol className="tl-steps" aria-label="Steps">
                  {STEPS.map((s, i) => <li key={s} className={at >= i ? "is-on" : ""}><span className="tl-sr">Step {i + 1} of {STEPS.length}{s === step ? " (current)" : ""}</span></li>)}
                </ol>
              </div>
            )}

            {step === "welcome" && (
              <div className="tl-open-welcome">
                <h1 className="tl-display tl-display-sm" ref={head} tabIndex={-1}>Open your account <em>in five minutes.</em></h1>
                <p className="tl-lede">You’ll need your ID and your phone’s camera. We check who you are the way a bank must, then your card is ready to use straight away.</p>
                <ul className="tl-rows tl-open-list">
                  <li className="tl-row"><span className="tl-swatch tl-cat-groceries"><Icon name="user" size={16} /></span><span className="tl-row-main">Your details<span className="tl-row-sub">Name, contact, address</span></span></li>
                  <li className="tl-row"><span className="tl-swatch tl-cat-transport"><Icon name="id" size={16} /></span><span className="tl-row-main">Your ID<span className="tl-row-sub">License, state ID or passport</span></span></li>
                  <li className="tl-row"><span className="tl-swatch tl-cat-dining"><Icon name="face" size={16} /></span><span className="tl-row-main">A selfie<span className="tl-row-sub">To match you to your ID</span></span></li>
                </ul>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> Preview mode: this uses a sample applicant. Nothing you enter is kept, and your camera is never used.</p>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={() => go("details")}>Start <Icon name="arrow" size={18} /></button>
              </div>
            )}

            {step === "details" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>About you</h1>
                <p className="tl-meta">A sample applicant’s details, filled in for the preview.</p>
                <div className="tl-card tl-fields">
                  {APPLICANT.map(([label, v]) => (
                    <label key={label} className="tl-ro-field">
                      <span>{label}</span>
                      <input type="text" value={v} readOnly autoComplete="off" tabIndex={-1} />
                    </label>
                  ))}
                </div>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={() => go("id")}>Continue <Icon name="arrow" size={18} /></button>
              </>
            )}

            {step === "id" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Choose your ID</h1>
                <div className="tl-choices" role="radiogroup" aria-label="Kind of ID">
                  {IDS.map((d) => (
                    <button key={d.id} type="button" role="radio" aria-checked={idType === d.id} tabIndex={idType === d.id ? 0 : -1}
                      className={`tl-choice${idType === d.id ? " is-on" : ""}`} onClick={() => setIdType(d.id)}
                      onKeyDown={(e) => {
                        const i = IDS.findIndex((x) => x.id === idType);
                        const n = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
                        if (!n) return; e.preventDefault();
                        const nx = IDS[(i + n + IDS.length) % IDS.length]; setIdType(nx.id);
                        e.currentTarget.parentElement.querySelectorAll("[role=radio]")[IDS.indexOf(nx)]?.focus();
                      }}>
                      <Icon name="id" size={22} />
                      <span className="tl-row-main">{d.name}<span className="tl-row-sub">{d.sub}</span></span>
                      <span className="tl-radio" aria-hidden="true" />
                    </button>
                  ))}
                </div>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" onClick={() => go("scan")}>Scan my ID <Icon name="arrow" size={18} /></button>
              </>
            )}

            {step === "scan" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Scan your ID</h1>
                <div className={`tl-viewfinder is-${scan}`}>
                  <div className="tl-vf-card"><SampleId side={scanSide} /></div>
                  <span className="tl-vf-corners" aria-hidden="true"><i /><i /><i /><i /></span>
                  <span className="tl-vf-sweep" aria-hidden="true" />
                </div>
                <p className="tl-scan-msg" role="status">{scan.endsWith("done") || scan === "done" ? <Icon name="check" size={18} /> : null}{scanMsg}</p>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> A sample ID, animated. This preview never turns on your camera.</p>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" aria-disabled={scan !== "done"} onClick={() => scan === "done" && go("selfie")}>Continue <Icon name="arrow" size={18} /></button>
              </>
            )}

            {step === "selfie" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Take a selfie</h1>
                <div className={`tl-selfie is-${selfie}`} style={{ "--p": selfie / 3 }}>
                  <svg className="tl-selfie-ring" viewBox="-10 -10 240 280" aria-hidden="true"><ellipse cx="110" cy="130" rx="120" ry="100" pathLength="1" /></svg>
                  <span className="tl-selfie-face" aria-hidden="true">
                    <svg viewBox="0 0 120 140"><ellipse cx="60" cy="58" rx="34" ry="42" /><path d="M14 140c4-28 22-40 46-40s42 12 46 40" /><circle cx="47" cy="54" r="3" /><circle cx="73" cy="54" r="3" /><path d="M48 76c7 6 17 6 24 0" /></svg>
                  </span>
                </div>
                <p className="tl-scan-msg" role="status">{selfie >= 3 ? <Icon name="check" size={18} /> : null}{selfieMsg}</p>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> A drawn face, animated. This preview never turns on your camera.</p>
                <button type="button" className="tl-btn tl-btn-primary tl-btn-block" aria-disabled={selfie < 3} onClick={() => selfie >= 3 && go("checks")}>Continue <Icon name="arrow" size={18} /></button>
              </>
            )}

            {step === "checks" && (
              <>
                <h1 className="tl-h1" ref={head} tabIndex={-1}>Checking it’s you</h1>
                <ul className="tl-checks" aria-live="polite">
                  {CHECKS.map((c, i) => (
                    <li key={c} className={i < checks ? "is-done" : i === checks ? "is-now" : ""}>
                      <span className="tl-check-dot" aria-hidden="true">{i < checks ? <Icon name="check" size={16} /> : null}</span>
                      <span>{c}</span>
                      <span className="tl-sr">{i < checks ? " (done)" : i === checks ? " (checking)" : ""}</span>
                    </li>
                  ))}
                </ul>
                <p className="tl-preview-line"><Icon name="shield" size={16} /> Simulated checks on sample details. No real check is made.</p>
              </>
            )}

            {step === "ready" && (
              <div className="tl-ready">
                <Card3D arrive className="tl-card3d-ready" label="Your new Tessel debit card (sample)" />
                <h1 className="tl-display tl-display-sm tl-center" ref={head} tabIndex={-1}>You’re in, <em>Alex.</em></h1>
                <p className="tl-lede tl-center">Your card is ready to use in the app now. The physical card arrives in five to seven days.</p>
                <a href="/build/tessel/app/" className="tl-btn tl-btn-primary tl-btn-block">Go to your account <Icon name="arrow" size={18} /></a>
                <p className="tl-meta tl-center">Preview mode: a sample account. No account was opened.</p>
              </div>
            )}
          </div>
        </main>
      </div>
      <aside className="tl-app-aside">
        <p><strong>Preview mode.</strong> Tessel is a design concept, not a bank. This sign-up uses a sample applicant, keeps nothing and never uses a camera.</p>
        <a href="/build/tessel/" className="tl-link">About Tessel</a>
      </aside>
    </div>
  );
}
