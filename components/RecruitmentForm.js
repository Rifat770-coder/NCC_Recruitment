'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import styles from './RecruitmentForm.module.css';
import Toast from './Toast';
import CustomSelect from './CustomSelect';

const SKILLS = [
  { value: 'Competitive Programming', icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4' },
  { value: 'Web Development',         icon: 'M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9' },
  { value: 'App Development',         icon: 'M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z' },
  { value: 'Graphics Design',         icon: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01' },
  { value: 'Cyber Security',          icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z' },
  { value: 'Robotics',                icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
  { value: 'Gaming',                  icon: 'M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z' },
];

const DEPARTMENTS = ['CSE', 'EEE', 'TE', 'IPE', 'FDAE'];

function getTodayString() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function RecruitmentForm() {
  const router = useRouter();
  const [activeStep, setActiveStep] = useState(1);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);       // ← actual File object
  const [toast, setToast] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState('');   // ← status message during submit

  const [form, setForm] = useState({
    name: '', studentId: '', department: '', contact: '',
    email: '', applicationDate: getTodayString(),
    skills: [], othersSkill: '', priorKnowledge: '', whyJoin: '',
  });

  // Intersection Observer for progress steps
  const step1Ref = useRef(null);
  const step2Ref = useRef(null);
  const step3Ref = useRef(null);

  useEffect(() => {
    const refs = [
      { ref: step1Ref, step: 1 },
      { ref: step2Ref, step: 2 },
      { ref: step3Ref, step: 3 },
    ];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const found = refs.find((r) => r.ref.current === entry.target);
            if (found) setActiveStep(found.step);
          }
        });
      },
      { threshold: 0.5 }
    );
    refs.forEach(({ ref }) => { if (ref.current) observer.observe(ref.current); });
    return () => observer.disconnect();
  }, []);

  const showToast = useCallback((text, type = 'error') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 6000);
  }, []);

  function handleInput(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handleSkillToggle(skill) {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill)
        ? prev.skills.filter((s) => s !== skill)
        : [...prev.skills, skill],
    }));
  }

  function handlePhotoChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { showToast('Photo size should be less than 5MB'); return; }
    if (!file.type.startsWith('image/')) { showToast('Please upload a valid image file'); return; }
    setPhotoFile(file);  // ← store the File object for upload
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const hasSkill = form.skills.length > 0 || form.othersSkill.trim();
    if (!hasSkill) {
      showToast('Please select at least one skill or specify other skills');
      step2Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSubmitting(true);
    try {
      const allSkills = [...form.skills];
      if (form.othersSkill.trim()) allSkills.push('Others: ' + form.othersSkill.trim());

      // ── Step 1: Duplicate check ──
      setSubmitStatus('Checking for duplicates...');
      const dupRes = await fetch('/api/check-duplicate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email:     form.email,
          phone:     form.contact,
          studentId: form.studentId,
        }),
      });
      const dupData = await dupRes.json();
      if (dupData.isDuplicate) {
        const fields = dupData.fields.join(', ');
        showToast(`Already applied! ${fields} already in use.`, 'error');
        step1Ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setIsSubmitting(false);
        setSubmitStatus('');
        return;
      }

      // ── Step 1: Upload photo to Appwrite Storage (if provided) ──
      let photoFileId = null;
      if (photoFile) {
        setSubmitStatus('Uploading photo...');
        const photoFormData = new FormData();
        photoFormData.append('photo', photoFile);

        const photoRes = await fetch('/api/upload-photo', {
          method: 'POST',
          body: photoFormData,
        });
        const photoData = await photoRes.json();

        if (!photoRes.ok) {
          // Photo upload failed — warn but continue without photo
          console.warn('Photo upload failed:', photoData.error);
          showToast('Photo upload failed, submitting without photo.', 'error');
        } else {
          photoFileId = photoData.fileId;
          console.log('✅ Photo uploaded:', photoFileId);
        }
      }

      // ── Step 2: Submit form data to Appwrite Database ──
      setSubmitStatus('Saving application...');
      const payload = {
        name: form.name,
        studentId: form.studentId,
        department: form.department,
        contact: form.contact,
        email: form.email,
        applicationDate: form.applicationDate,
        skills: allSkills.join(', '),
        priorKnowledge: form.priorKnowledge,
        whyJoin: form.whyJoin,
        photoFileId,   // ← null if no photo, or the Appwrite file ID
      };

      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');

      // Save to sessionStorage for success page
      const appData = {
        applicationNumber: data.applicationNumber,   // ← from server (serial)
        name: form.name,
        studentId: form.studentId,
        department: form.department,
        contact: form.contact,
        email: form.email,
        date: form.applicationDate,
        skills: allSkills.join(', '),
        priorKnowledge: form.priorKnowledge,
        whyJoin: form.whyJoin,
        photoFileId,
        submittedDate: new Date().toLocaleString(),
      };
      sessionStorage.setItem('applicationData', JSON.stringify(appData));
      router.push('/success');
    } catch (err) {
      showToast('Error: ' + err.message);
    } finally {
      setIsSubmitting(false);
      setSubmitStatus('');
    }
  }

  return (
    <>
      {/* Animated background */}
      <div className={styles.pageBackground}>
        <div className={styles.backgroundShapes}>
          <div className={`${styles.shape} ${styles.shape1}`} />
          <div className={`${styles.shape} ${styles.shape2}`} />
          <div className={`${styles.shape} ${styles.shape3}`} />
        </div>
      </div>

      <div className={styles.container}>
        {/* Header */}
        <header className={styles.pageHeader}>
          <div className={styles.brand}>
            <div className={styles.logoModern}>
              <Image src="/ncc-logo.png" alt="NCC Logo" width={80} height={80} style={{ objectFit: 'contain' }} />
            </div>
            <div className={styles.brandText}>
              <h1>NITER Computer Club</h1>
              <p>Join Our Tech Community</p>
            </div>
          </div>
        </header>

        <div className={styles.formContainer}>
          {/* Progress Steps */}
          <div className={styles.progressSteps}>
            {[
              { n: 1, label: 'Personal Info' },
              { n: 2, label: 'Skills & Interests' },
              { n: 3, label: 'Review & Submit' },
            ].map(({ n, label }, i) => (
              <div key={n} className={styles.stepWrapper}>
                <div className={`${styles.step} ${activeStep === n ? styles.stepActive : ''}`}>
                  <div className={styles.stepNumber}>{n}</div>
                  <div className={styles.stepLabel}>{label}</div>
                </div>
                {i < 2 && <div className={styles.stepLine} />}
              </div>
            ))}
          </div>

          <form onSubmit={handleSubmit}>
            {/* ── STEP 1: Personal Info ── */}
            <div className={styles.formCard} id="step1" ref={step1Ref}>
              <div className={styles.cardHeader}>
                <h2>Personal Information</h2>
                <p>Tell us about yourself</p>
              </div>

              {/* Photo Upload */}
              <div className={styles.photoUploadSection}>
                <div className={styles.photoPreviewContainer}>
                  <div className={`${styles.photoPreview} ${photoPreview ? styles.hasImage : ''}`}>
                    {photoPreview ? (
                      <img src={photoPreview} alt="Applicant" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <>
                        <svg className={styles.photoIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span className={styles.photoLabel}>Upload Photo</span>
                      </>
                    )}
                  </div>
                  <input type="file" id="photoUpload" accept="image/*" hidden onChange={handlePhotoChange} />
                  <button type="button" className={styles.photoUploadBtn} onClick={() => document.getElementById('photoUpload').click()}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Choose Photo
                  </button>
                </div>
              </div>

              <div className={styles.formGrid}>
                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label htmlFor="name">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                    Full Name
                  </label>
                  <input type="text" id="name" name="name" placeholder="Enter your full name" required value={form.name} onChange={handleInput} />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="studentId">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>
                    Student ID
                  </label>
                  <input type="text" id="studentId" name="studentId" placeholder="e.g., CS-2405011" required value={form.studentId} onChange={handleInput} />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="department">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                    Department
                  </label>
                  <CustomSelect
                    id="department"
                    name="department"
                    value={form.department}
                    onChange={handleInput}
                    required
                    placeholder="Select Department"
                    options={DEPARTMENTS.map(d => ({ value: d, label: d }))}
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label htmlFor="contact">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                    WhatsApp Number
                  </label>
                  <input type="tel" id="contact" name="contact" placeholder="01XXXXXXXXX" required value={form.contact} onChange={handleInput} />
                </div>

                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label htmlFor="email">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                    Email Address
                  </label>
                  <input type="email" id="email" name="email" placeholder="your.email@example.com" required value={form.email} onChange={handleInput} />
                </div>

                <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                  <label htmlFor="applicationDate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    Application Date
                  </label>
                  <input type="date" id="applicationDate" name="applicationDate" required value={form.applicationDate} onChange={handleInput} />
                </div>
              </div>
            </div>

            {/* ── STEP 2: Skills & Interests ── */}
            <div className={styles.formCard} id="step2" ref={step2Ref}>
              <div className={styles.cardHeader}>
                <h2>Skills &amp; Interests</h2>
                <p>Choose the fields you want to explore</p>
              </div>

              <div className={styles.skillsGrid}>
                {SKILLS.map(({ value, icon }) => (
                  <label
                    key={value}
                    className={`${styles.skillCard} ${form.skills.includes(value) ? styles.skillCardChecked : ''}`}
                  >
                    <input
                      type="checkbox"
                      name="skills"
                      value={value}
                      checked={form.skills.includes(value)}
                      onChange={() => handleSkillToggle(value)}
                      style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
                    />
                    <div className={styles.skillContent}>
                      <svg className={styles.skillIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icon} />
                      </svg>
                      <span>{value}</span>
                    </div>
                    <div className={styles.checkmark}>✓</div>
                  </label>
                ))}

                {/* Others card */}
                <div className={`${styles.skillCard} ${styles.othersCard}`}>
                  <div className={styles.skillContent}>
                    <svg className={styles.skillIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <input
                      type="text"
                      name="othersSkill"
                      placeholder="Other skills..."
                      value={form.othersSkill}
                      onChange={handleInput}
                    />
                  </div>
                </div>
              </div>

              <div className={styles.textareaGroup}>
                <label>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" /></svg>
                  Prior Knowledge &amp; Experience
                </label>
                <textarea
                  name="priorKnowledge"
                  rows={4}
                  placeholder="Tell us about your experience in the fields above. If none, just write 'No prior experience'"
                  required
                  value={form.priorKnowledge}
                  onChange={handleInput}
                />
              </div>

              <div className={styles.textareaGroup}>
                <label>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Why Join NiTER Computer Club?
                </label>
                <textarea
                  name="whyJoin"
                  rows={4}
                  placeholder="Share your motivation for joining our community..."
                  required
                  value={form.whyJoin}
                  onChange={handleInput}
                />
              </div>
            </div>

            {/* ── STEP 3: Submit ── */}
            <div className={styles.formCard} id="step3" ref={step3Ref}>
              <div className={styles.cardHeader}>
                <h2>Final Step</h2>
                <p>Review and submit your application</p>
              </div>
              <div className={styles.submitContainer}>
                <button type="submit" className={styles.btnSubmit} disabled={isSubmitting}>
                  <svg className={styles.btnIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{isSubmitting ? 'Submitting...' : 'Submit Application'}</span>
                </button>
                {isSubmitting && (
                  <div className={styles.loadingState}>
                    <div className={styles.spinner} />
                    <span>{submitStatus || 'Submitting your application...'}</span>
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>

        <footer className={styles.pageFooter}>
          <p>© 2026 NiTER Computer Club. All rights reserved.</p>
          <p className={styles.footerNote}>Your data is securely stored and will only be used for recruitment purposes.</p>
        </footer>
      </div>

      {toast && <Toast text={toast.text} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}
