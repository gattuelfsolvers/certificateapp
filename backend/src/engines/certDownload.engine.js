const path = require('path');
const fs = require('fs');
const { downloadCertificatePDF2 } = require('../services/downloadEngine2.service');

/**
 * Certificate-Type Dedicated Download Engine
 *
 * Different Jharsewa certificate types show different document link names
 * inside the "Related Documents" dialog:
 *  - Caste (JHCSC / JHCST / JHCBC / JHCOB): OutputCertificatecentralEng / OutputCertificateEng
 *  - Income (JHIC): outputcertificateEng / OutputCertificateEng / Income
 *  - Residential (JHLRCO / JHRES): outputcertificateEng / LocalResident / Residential
 *  - Others (JHEWS / JHMC / etc.): fallback to generic English output certificate
 */

function detectCertCategory(refNo = '') {
  const r = String(refNo).toUpperCase().trim();
  if (r.startsWith('JHIC')) return 'INCOME';
  if (r.startsWith('JHLRCO') || r.startsWith('JHRES') || r.startsWith('JHRC') || r.startsWith('JHLRSDO')) return 'RESIDENTIAL';
  if (r.startsWith('JHCBC') || r.startsWith('JHCSC') || r.startsWith('JHCST') || r.startsWith('JHCOB') || r.startsWith('JHOBCH')) return 'CASTE';
  if (r.startsWith('JHEWS')) return 'EWS';
  if (r.startsWith('JHMC')) return 'MARRIAGE';
  return 'GENERAL';
}

const DOWNLOAD_LINK_PRIORITIES = {
  INCOME: [
    'incomecertificate',
    'outputcertificateeng',
    'outputcertificate',
    'english',
    'certificate'
  ],
  CASTE: [
    'outputcertificatecentraleng',
    'outputcertificateeng',
    'outputeng',
    'outputcertificate',
    'castecertificate',
    'english',
    'certificate'
  ],
  RESIDENTIAL: [
    'lrccertificate',
    'outputcertificateeng',
    'output',
    'localresident',
    'residentialcertificate',
    'outputcertificate',
    'english',
    'certificate'
  ],
  EWS: [
    'outputcertificateeng',
    'ewscertificate',
    'outputcertificate',
    'english',
    'certificate'
  ],
  MARRIAGE: [
    'outputcertificateeng',
    'marriagecertificate',
    'outputcertificate',
    'english',
    'certificate'
  ],
  GENERAL: [
    'outputcertificatecentraleng',
    'outputcertificateeng',
    'outputcertificate',
    'english',
    'certificate'
  ]
};

function buildSafeFileName(applicantName, refNo) {
  const safeApplicant = String(applicantName || 'Certificate').replace(/[\\/:*?"<>|]+/g, ' ').trim();
  const safeRef = String(refNo || '').trim().replace(/[\\/:*?"<>|]+/g, '_');
  return `${safeApplicant}_${safeRef}.pdf`;
}

/**
 * Main entry point to download an English certificate PDF using the
 * certificate-type-specific strategy.
 */
async function downloadCertificateByType(cert = {}) {
  const refNo = String(cert.refNo || '').trim().toUpperCase();
  if (!refNo) throw new Error('Certificate refNo is required.');

  const category = detectCertCategory(refNo);
  const priorities = DOWNLOAD_LINK_PRIORITIES[category] || DOWNLOAD_LINK_PRIORITIES.GENERAL;
  const downloadsDir = path.join(__dirname, '../../public/downloads');
  if (!fs.existsSync(downloadsDir)) fs.mkdirSync(downloadsDir, { recursive: true });

  const fileName = `${refNo.replace(/[\\/:*?"<>|]+/g, '_')}.pdf`;
  const targetPath = path.join(downloadsDir, fileName);

  // Return cached original file immediately if it already exists and is a valid PDF
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 100) {
    return {
      success: true,
      cached: true,
      category,
      fileName,
      pdfPath: targetPath
    };
  }

  // Global single-Chrome mutex lock with auto-release if older than 60s
  if (global.__cscDownloadLock) {
    const lockAgeMs = Date.now() - (global.__cscDownloadLockSince || 0);
    if (lockAgeMs < 60000) {
      throw new Error('Background download chal raha hai, kripya 15-20 second baad Retry dabayein.');
    }
    console.warn('⚠️ [CertDownloadEngine] Releasing stale download lock (>60s).');
    global.__cscDownloadLock = false;
  }

  console.log(`🚀 [CertDownloadEngine] Category=${category} | Ref=${refNo} | LinkPriorities=${priorities.join(', ')}`);

  global.__cscDownloadLock = true;
  global.__cscDownloadLockSince = Date.now();
  let result = null;
  try {
    // Invoke core download engine with category metadata attached
    result = await downloadCertificatePDF2({
      ...cert,
      refNo,
      _downloadCategory: category,
      _linkPriorities: priorities
    }, null);
  } finally {
    global.__cscDownloadLock = false;
    global.__cscDownloadLockSince = 0;
  }

  const sourcePath = result && (result.pdfPath || result.filePath || result.path);
  if (sourcePath && fs.existsSync(sourcePath)) {
    return {
      success: true,
      cached: false,
      category,
      fileName: path.basename(sourcePath),
      pdfPath: sourcePath
    };
  }

  // Fallback: match by serial number inside downloadsDir (no duplicate copy)
  const numPart = refNo.split('/').pop();
  const found = fs.readdirSync(downloadsDir).find(f => f.toLowerCase().endsWith('.pdf') && f.includes(numPart));
  if (found) {
    return {
      success: true,
      cached: false,
      category,
      fileName: found,
      pdfPath: path.join(downloadsDir, found)
    };
  }

  throw new Error(`[${category}] PDF download nahi ho saka (${refNo}). Kripya dubara koshish karein.`);
}

module.exports = {
  detectCertCategory,
  DOWNLOAD_LINK_PRIORITIES,
  buildSafeFileName,
  downloadCertificateByType
};
