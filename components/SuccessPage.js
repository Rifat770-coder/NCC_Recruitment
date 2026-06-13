'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import styles from './SuccessPage.module.css';

const APPWRITE_ENDPOINT  = process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT;
const APPWRITE_PROJECT   = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID;
const APPWRITE_BUCKET    = process.env.NEXT_PUBLIC_APPWRITE_BUCKET_ID;

export default function SuccessPage() {
  const [appData, setAppData] = useState(null);
  const [pdfLoading, setPdfLoading] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem('applicationData');
    if (raw) {
      setAppData(JSON.parse(raw));
      setTimeout(() => sessionStorage.removeItem('applicationData'), 300000);
    }
  }, []);

  // Fetch any image URL and convert to base64 for jsPDF
  async function fetchImageAsBase64(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn('Image fetch failed:', url, res.status);
        return null;
      }
      const blob = await res.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror  = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.warn('Image fetch error:', url, err.message);
      return null;
    }
  }

  // Convert image base64 → faded watermark base64 using canvas
  function makeWatermark(base64, opacity = 0.08) {
    return new Promise((resolve) => {
      const img = new window.Image();
      img.onload = () => {
        const SIZE = 400; // canvas size (square)
        const canvas = document.createElement('canvas');
        canvas.width  = SIZE;
        canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, SIZE, SIZE);
        ctx.globalAlpha = opacity;
        // Draw image centered & scaled to fill canvas
        const scale = SIZE / Math.max(img.width, img.height);
        const w = img.width  * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (SIZE - w) / 2, (SIZE - h) / 2, w, h);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => resolve(null);
      img.src = base64;
    });
  }

  async function downloadPDF() {
    if (!appData) return;
    setPdfLoading(true);

    try {
      const { jsPDF } = await import('jspdf');
      const doc    = new jsPDF();
      const PAGE_W = 210;
      const MARGIN = 20;
      const lh     = 9;

      /* ── Fetch NCC logo & applicant photo in parallel ── */
      const logoUrl  = `${window.location.origin}/ncc-logo.png`;
      // Use server-side proxy to avoid CORS issues when fetching from Appwrite
      const photoUrl = appData.photoFileId
        ? `${window.location.origin}/api/photo-proxy?fileId=${appData.photoFileId}`
        : null;

      const [logoBase64, photoBase64] = await Promise.all([
        fetchImageAsBase64(logoUrl),
        photoUrl ? fetchImageAsBase64(photoUrl) : Promise.resolve(null),
      ]);

      // Create faded watermark from logo
      const watermarkBase64 = logoBase64 ? await makeWatermark(logoBase64, 0.08) : null;

      /* ════════════════════════════════════════
         HELPER — draw watermark on current page
         ════════════════════════════════════════ */
      function drawWatermark() {
        if (!watermarkBase64) return;
        // Center of page, large square
        const WM_SIZE = 120; // mm
        const WM_X = (PAGE_W - WM_SIZE) / 2;
        const WM_Y = (297   - WM_SIZE) / 2;  // A4 height = 297mm
        doc.addImage(watermarkBase64, 'PNG', WM_X, WM_Y, WM_SIZE, WM_SIZE);
      }

      // Draw watermark on page 1 immediately
      drawWatermark();

      /* ════════════════════════════════════════
         HEADER — full white, no blue background
         ════════════════════════════════════════ */

      // NCC Logo — centered at top
      const LOGO_W = 30;
      const LOGO_H = 30;
      const LOGO_X = (PAGE_W - LOGO_W) / 2;
      const LOGO_Y = 10;
      if (logoBase64) {
        const logoFmt = logoBase64.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(logoBase64, logoFmt, LOGO_X, LOGO_Y, LOGO_W, LOGO_H);
      }

      // Title below logo
      doc.setTextColor(0, 0, 0);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(20);
      doc.text('NITER Computer Club', PAGE_W / 2, LOGO_Y + LOGO_H + 8, { align: 'center' });

      // Subtitle
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(12);
      doc.setTextColor(80, 80, 80);
      doc.text('Member Recruitment Form', PAGE_W / 2, LOGO_Y + LOGO_H + 16, { align: 'center' });

      // Thin divider line under header
      doc.setDrawColor(180, 180, 180);
      doc.setLineWidth(0.4);
      doc.line(MARGIN, LOGO_Y + LOGO_H + 21, PAGE_W - MARGIN, LOGO_Y + LOGO_H + 21);

      doc.setTextColor(0, 0, 0);
      let yPos = LOGO_Y + LOGO_H + 30;

      /* ════════════════════════════════════════
         APPLICANT PHOTO — right side
         ════════════════════════════════════════ */
      const PHOTO_W = 35;
      const PHOTO_H = 42;
      const PHOTO_X = PAGE_W - MARGIN - PHOTO_W;
      const PHOTO_Y = yPos;

      if (photoBase64) {
        const fmt = photoBase64.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(photoBase64, fmt, PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);
        doc.setDrawColor(200, 200, 200);
        doc.setLineWidth(0.3);
        doc.rect(PHOTO_X, PHOTO_Y, PHOTO_W, PHOTO_H);
      }

      /* ════════════════════════════════════════
         APPLICATION DETAILS — left side
         ════════════════════════════════════════ */
      const TEXT_RIGHT = PHOTO_X - 5;   // text stays left of photo

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(0, 0, 0);
      doc.text('Application Details:', MARGIN, yPos);
      yPos += lh * 1.8;

      const details = [
        ['Application Number:', appData.applicationNumber || 'N/A'],
        ['Full Name:',          appData.name              || 'N/A'],
        ['Student ID:',         appData.studentId         || 'N/A'],
        ['Department:',         appData.department        || 'N/A'],
        ['WhatsApp Number:',    appData.contact           || 'N/A'],
        ['Email Address:',      appData.email             || 'N/A'],
        ['Application Date:',   appData.date              || 'N/A'],
        ['Submitted On:',       appData.submittedDate     || new Date().toLocaleString()],
      ];

      doc.setFontSize(11);
      details.forEach(([label, value]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(label, MARGIN, yPos);
        doc.setFont('helvetica', 'normal');
        const wrapped = doc.splitTextToSize(String(value), TEXT_RIGHT - 75);
        doc.text(wrapped, 75, yPos);
        yPos += lh * Math.max(1, wrapped.length) + 1;
      });

      // Ensure content starts below the photo
      yPos = Math.max(yPos, PHOTO_Y + PHOTO_H + 8);
      yPos += 4;

      /* ── Divider ── */
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.4);
      doc.line(MARGIN, yPos, PAGE_W - MARGIN, yPos);
      yPos += lh + 2;

      /* ════════════════════════════════════════
         SKILLS & INTERESTS
         ════════════════════════════════════════ */
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Skills & Interests:', MARGIN, yPos);
      yPos += lh;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const skillsText = doc.splitTextToSize(appData.skills || 'N/A', PAGE_W - MARGIN * 2);
      doc.text(skillsText, MARGIN, yPos);
      yPos += skillsText.length * lh + lh;

      /* ════════════════════════════════════════
         PRIOR KNOWLEDGE
         ════════════════════════════════════════ */
      if (yPos > 250) { doc.addPage(); drawWatermark(); yPos = 20; }
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Prior Knowledge & Experience:', MARGIN, yPos);
      yPos += lh;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const knowledgeText = doc.splitTextToSize(appData.priorKnowledge || 'N/A', PAGE_W - MARGIN * 2);
      doc.text(knowledgeText, MARGIN, yPos);
      yPos += knowledgeText.length * lh + lh;

      /* ════════════════════════════════════════
         WHY JOIN
         ════════════════════════════════════════ */
      if (yPos > 250) { doc.addPage(); drawWatermark(); yPos = 20; }
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Why Join NITER Computer Club:', MARGIN, yPos);
      yPos += lh;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      const whyText = doc.splitTextToSize(appData.whyJoin || 'N/A', PAGE_W - MARGIN * 2);
      doc.text(whyText, MARGIN, yPos);

      /* ════════════════════════════════════════
         FOOTER — every page
         ════════════════════════════════════════ */
      const pageCount = doc.internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(9);
        doc.setTextColor(150, 150, 150);
        doc.text('© 2026 NITER Computer Club. All rights reserved.', PAGE_W / 2, 285, { align: 'center' });
        doc.text(`Page ${i} of ${pageCount}`, PAGE_W / 2, 291, { align: 'center' });
      }

      doc.save(`NCC_Application_${appData.applicationNumber || 'Receipt'}.pdf`);
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <div className={styles.body}>
      <div className={styles.successContainer}>
        <div className={styles.successIcon}>
          <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className={styles.heading}>Application Submitted Successfully!</h1>
        <p className={styles.message}>
          Thank you for applying to <strong>NITER Computer Club</strong>!{' '}
          Your application has been received and our team will review it shortly.
        </p>

        <div className={styles.applicationDetails}>
          {[
            ['Application Number:', appData?.applicationNumber],
            ['Name:',               appData?.name],
            ['Student ID:',         appData?.studentId],
            ['Department:',         appData?.department],
            ['Submitted:',          appData?.submittedDate],
          ].map(([label, value]) => (
            <div key={label} className={styles.detailRow}>
              <span className={styles.detailLabel}>{label}</span>
              <span className={styles.detailValue}>{value || 'N/A'}</span>
            </div>
          ))}
        </div>

        <div className={styles.buttonGroup}>
          <button
            className={`${styles.btn} ${styles.btnDownload}`}
            onClick={downloadPDF}
            disabled={pdfLoading}
          >
            {pdfLoading ? (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" style={{ animation: 'spin 1s linear infinite' }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Generating PDF...
              </>
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Download PDF
              </>
            )}
          </button>
          <Link href="/" className={`${styles.btn} ${styles.btnHome}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
