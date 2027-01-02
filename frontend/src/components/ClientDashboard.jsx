import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, RefreshCw, MessageSquare, Search, Filter,
  CheckCircle2, Clock, AlertTriangle, XCircle, IndianRupee,
  Smartphone, ExternalLink, Printer, Edit, Trash2, Shield, Settings, Activity, Users, Send, Layers, Tag, PlusCircle, Zap, Download, Upload, X, ShieldAlert,
  Key, User, Lock, ShieldCheck, Building2, Store, Phone, MapPin, BadgeCheck, LogOut, Eye, PanelRight, PanelRightClose, Code, LayoutDashboard, Sliders, MoreVertical, Power,
  PartyPopper, ArrowRight, Sparkles, StopCircle
} from 'lucide-react';
import { CERTIFICATE_CATEGORIES as DEFAULT_CATEGORIES, getDynamicRefPrefix } from '../constants/certificateTypes';
import { 
  fetchCertificatesFromFirebase, 
  subscribeCertificatesFromFirebase, 
  requestCertificateSyncOnFirebase, 
  requestBulkSyncOnFirebase, 
  stopAllCertificateSyncOnFirebase,
  saveCertificateToFirebase, 
  deleteCertificateFromFirebase,
  subscribeWhatsAppTemplatesFromFirebase,
  subscribeAppSettingsFromFirebase
} from '../firebase';
import CodeMasterView from './CodeMasterView';
import ProfileSettingsView from './ProfileSettingsView';
import MessageMasterView from './MessageMasterView';
import LocalEngineChecker from './LocalEngineChecker';
import axios from 'axios';

const getActiveCategories = () => {
  const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('CUSTOM_CERT_CATEGORIES') : null;
  if (saved) {
    try { return JSON.parse(saved); } catch (e) {}
  }
  return DEFAULT_CATEGORIES;
};

const getApiBaseUrl = () => {
  const custom = typeof localStorage !== 'undefined' ? localStorage.getItem('CUSTOM_API_BASE') : null;
  if (custom && custom.trim()) return custom.trim();
  if (import.meta.env.VITE_API_BASE_URL) return import.meta.env.VITE_API_BASE_URL;
  if (typeof window !== 'undefined' && (window.location.hostname.includes('onrender.com') || window.location.port === '5000')) {
    return '/api';
  }
  return 'http://localhost:5000/api';
};

let API_BASE = getApiBaseUrl();

const formatDateDDMMYYYY = (dateStr) => {
  if (!dateStr) return 'N/A';
  
  const str = String(dateStr).trim();
  if (str.includes('-')) {
    const parts = str.split('T')[0].split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      if (year.length === 4) {
        const dd = day.padStart(2, '0');
        const mm = month.padStart(2, '0');
        return `${dd}-${mm}-${year}`;
      }
    }
  }

  const dateObj = new Date(dateStr);
  if (isNaN(dateObj.getTime())) return 'N/A';

  const dd = String(dateObj.getDate()).padStart(2, '0');
  const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
  const yyyy = dateObj.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
};

const getStatusBadgeStyle = (status) => {
  const s = String(status || 'INITIATED').toUpperCase();

  if (s.includes('DELIVERED')) {
    return 'bg-emerald-600 text-white border border-emerald-700 font-extrabold shadow-2xs';
  }
  if (s.includes('REJECTED')) {
    return 'bg-rose-600 text-white border border-rose-700 font-extrabold shadow-2xs';
  }
  if (s.includes('HOLD')) {
    return 'bg-amber-400 text-slate-950 border border-amber-500 font-black';
  }
  if (s.includes('WAITING') || s.includes('WAIT')) {
    return 'bg-yellow-100 text-yellow-900 border border-yellow-300 font-extrabold';
  }
  if (s.includes('PROCESS') || s.includes('UNDER_PROCESS')) {
    return 'bg-emerald-100 text-emerald-900 border border-emerald-300 font-extrabold';
  }
  if (s.includes('INITIATED')) {
    return 'bg-sky-100 text-sky-900 border border-sky-300 font-extrabold';
  }

  return 'bg-slate-100 text-slate-800 border border-slate-300 font-extrabold';
};

const getCertFullDisplayName = (code) => {
  if (!code) return 'N/A';
  const categories = getActiveCategories();
  for (const cat of categories) {
    const sub = cat.subServices?.find(s => s.code === code);
    if (sub) {
      return sub.name || cat.title || code;
    }
    if (cat.id === code || cat.name === code) {
      return cat.title || cat.name;
    }
  }
  return code;
};

const CATEGORY_COLOR_STYLES = {
  income: {
    cardBg: 'bg-emerald-50/80 border-emerald-200/90',
    titleText: 'text-emerald-900',
    borderDivider: 'border-emerald-200/60',
    btnBg: 'bg-emerald-600 hover:bg-emerald-700 text-white'
  },
  caste: {
    cardBg: 'bg-purple-50/80 border-purple-200/90',
    titleText: 'text-purple-900',
    borderDivider: 'border-purple-200/60',
    btnBg: 'bg-purple-600 hover:bg-purple-700 text-white'
  },
  residential: {
    cardBg: 'bg-blue-50/80 border-blue-200/90',
    titleText: 'text-blue-900',
    borderDivider: 'border-blue-200/60',
    btnBg: 'bg-blue-600 hover:bg-blue-700 text-white'
  },
  obc: {
    cardBg: 'bg-fuchsia-50/80 border-fuchsia-200/90',
    titleText: 'text-fuchsia-900',
    borderDivider: 'border-fuchsia-200/60',
    btnBg: 'bg-fuchsia-600 hover:bg-fuchsia-700 text-white'
  },
  ews: {
    cardBg: 'bg-teal-50/80 border-teal-200/90',
    titleText: 'text-teal-900',
    borderDivider: 'border-teal-200/60',
    btnBg: 'bg-teal-600 hover:bg-teal-700 text-white'
  },
  marriage: {
    cardBg: 'bg-rose-50/80 border-rose-200/90',
    titleText: 'text-rose-900',
    borderDivider: 'border-rose-200/60',
    btnBg: 'bg-rose-600 hover:bg-rose-700 text-white'
  },
  pancard: {
    cardBg: 'bg-amber-50/80 border-amber-200/90',
    titleText: 'text-amber-950',
    borderDivider: 'border-amber-200/60',
    btnBg: 'bg-amber-600 hover:bg-amber-700 text-white'
  }
};

export default function ClientDashboard({ clientData, onLogout }) {
  const [categories, setCategories] = useState(() => getActiveCategories());
  const CERTIFICATE_CATEGORIES = categories;

  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showHandedOverPage, setShowHandedOverPage] = useState(false);
  const [showRejectedPage, setShowRejectedPage] = useState(false);
  const [pendingHandoverCert, setPendingHandoverCert] = useState(null);
  const [downloadedFiles, setDownloadedFiles] = useState([]);
  const [isDownloadEngineOnline, setIsDownloadEngineOnline] = useState(false);
  const [isAutoDlEnabled, setIsAutoDlEnabled] = useState(false);
  const [autoDlStatus, setAutoDlStatus] = useState({ activeRefNo: null, queuedRefNos: [] });
  const [downloadPdfModal, setDownloadPdfModal] = useState({
    isOpen: false,
    step: 'DOWNLOADING', // 'DOWNLOADING' | 'SUCCESS' | 'ERROR'
    applicantName: '',
    refNo: '',
    fileName: '',
    errorReason: '',
    blobUrl: null,
    cert: null
  });
  const [certTypeFilter, setCertTypeFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'code_master' | 'profile'
  const [isSideMenuOpen, setIsSideMenuOpen] = useState(false); // Auto-hide by default
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  
  // Modal States & Multi-Item Draft List
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [syncingId, setSyncingId] = useState(null);
  const [toast, setToast] = useState(null);

  // Form States
  const [applicantInfo, setApplicantInfo] = useState({
    applicantName: '',
    mobile: '',
    address: ''
  });

  const [itemForm, setItemForm] = useState({
    certType: 'JHIC',
    refNo: `JHIC/${new Date().getFullYear()}/`,
    entryDate: new Date().toISOString().split('T')[0],
    totalFee: 100
  });

  const [draftList, setDraftList] = useState([]);
  const [paidAmountInput, setPaidAmountInput] = useState(100);

  // View, Edit & Print Receipt Modal States
  const [viewingCert, setViewingCert] = useState(null);
  const [editingCert, setEditingCert] = useState(null);
  const [receiptModalCert, setReceiptModalCert] = useState(null);
  const [isSendingWaReceipt, setIsSendingWaReceipt] = useState(false);
  const [editFormData, setEditFormData] = useState({
    id: '',
    refNo: '',
    applicantName: '',
    mobile: '',
    address: '',
    certType: 'JHIC',
    entryDate: '',
    currentStatus: 'INITIATED',
    totalFee: 100,
    paidAmount: 100
  });

  const [engineStatus, setEngineStatus] = useState('CHECKING'); // 'ONLINE' | 'OFFLINE' | 'CHECKING'
  const [isCheckingEngine, setIsCheckingEngine] = useState(false);
  const [showEngineModal, setShowEngineModal] = useState(false);

  // Center Popup Modal State for Live Jharsewa Status Result (Single)
  const [syncStatusModal, setSyncStatusModal] = useState({
    isOpen: false,
    certId: null,
    cert: null,
    refNo: '',
    applicantName: '',
    certType: '',
    mobile: '',
    oldStatus: 'INITIATED',
    newStatus: null,
    step: 'CHECKING', // 'CHECKING' | 'SUCCESS' | 'ERROR'
    errorReason: null
  });

  // Center Popup Modal State for Bulk Sync All
  const [bulkSyncModal, setBulkSyncModal] = useState({
    isOpen: false,
    step: 'CHECKING', // 'CHECKING' | 'SUCCESS' | 'ERROR'
    totalCount: 0,
    items: [], // [{ id, refNo, applicantName, certType, mobile, oldStatus, newStatus, status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'ERROR', errorReason }]
    syncedCount: 0,
    deliveredCount: 0,
    rejectedCount: 0,
    unchangedCount: 0,
    errorCount: 0
  });

  // Auto-scroll to whichever certificate is currently being scanned (PROCESSING) in the Bulk Sync modal
  const activeSyncItemId = bulkSyncModal.isOpen
    ? (bulkSyncModal.items.find(i => i.status === 'PROCESSING')?.id || null)
    : null;
  useEffect(() => {
    if (!activeSyncItemId) return;
    const el = document.getElementById(`bulk-sync-item-${activeSyncItemId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeSyncItemId]);

  // Set of Certificate IDs that received a newly updated status exclusively via Sync All
  const [newlyUpdatedCertIds, setNewlyUpdatedCertIds] = useState(new Set());

  // Real-time WhatsApp Templates from Firestore
  const [waTemplates, setWaTemplates] = useState([]);
  const [autoStatusWhatsApp, setAutoStatusWhatsApp] = useState(true);

  // Subscription Plan, Expiry & Free Trial Limit Check
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showExpiredModal, setShowExpiredModal] = useState(false);
  const isTrialPlan = (clientData?.planType === 'FREE_TRIAL') || (!clientData?.planType) || (clientData?.planType === 'TRIAL');
  const isLifetime = String(clientData?.planType || '').toUpperCase().includes('LIFETIME');

  // Strict Expiry Calculation
  const expiryDaysLeft = (() => {
    if (isLifetime) return 999999;
    if (clientData?.expiresAt) {
      const expDate = new Date(clientData.expiresAt);
      const diffTime = expDate.getTime() - Date.now();
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }
    return 30;
  })();

  const isLicenseExpired = !isLifetime && (expiryDaysLeft <= 0 || clientData?.status === 'EXPIRED');

  const maxEntriesAllowed = isTrialPlan ? 5 : 999999;
  const isTrialLimitReached = isTrialPlan && (certificates.length >= 5);

  useEffect(() => {
    const unsubTpl = subscribeWhatsAppTemplatesFromFirebase((tplList) => {
      if (tplList && tplList.length > 0) {
        setWaTemplates(tplList);
      }
    });

    const unsubSettings = subscribeAppSettingsFromFirebase((settings) => {
      if (settings && typeof settings.autoStatusWhatsApp === 'boolean') {
        setAutoStatusWhatsApp(settings.autoStatusWhatsApp);
      }
    });

    return () => {
      if (typeof unsubTpl === 'function') unsubTpl();
      if (typeof unsubSettings === 'function') unsubSettings();
    };
  }, []);

  useEffect(() => {
    if (engineStatus === 'OFFLINE' && !sessionStorage.getItem('SEEN_ENGINE_DOWNLOAD_PROMPT')) {
      setShowEngineModal(true);
      sessionStorage.setItem('SEEN_ENGINE_DOWNLOAD_PROMPT', 'true');
    }
  }, [engineStatus]);

  const currentClientId = clientData?.phone || clientData?.id || clientData?.hwid || 'DEFAULT_CLIENT';

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeCertificatesFromFirebase((data) => {
      setCertificates(data || []);
      setLoading(false);

      // Reactively update center status popup if open
      setSyncStatusModal((prev) => {
        if (!prev.isOpen || prev.step !== 'CHECKING' || !prev.certId) return prev;
        const updated = data?.find((c) => String(c.id) === String(prev.certId));
        if (updated) {
          const liveStatus = updated.currentStatus || updated.status;
          if (updated.syncStatus === 'COMPLETED' || (!updated.syncRequested && updated.syncStatus !== 'QUEUED' && updated.syncStatus !== 'PROCESSING' && updated.syncStatus !== 'ERROR' && updated.syncStatus !== 'STOPPED' && liveStatus)) {
            return {
              ...prev,
              step: 'SUCCESS',
              newStatus: liveStatus,
              cert: updated
            };
          } else if (updated.syncStatus === 'ERROR' || updated.syncStatus === 'STOPPED') {
            return {
              ...prev,
              step: 'ERROR',
              errorReason: updated.syncError || (updated.syncStatus === 'STOPPED' ? 'Sync process stopped by user' : 'Jharsewa portal query error or timeout'),
              cert: updated
            };
          }
        }
        return prev;
      });

      // Reactively update Bulk Sync All popup if open
      setBulkSyncModal((prev) => {
        if (!prev.isOpen || prev.items.length === 0) return prev;
        
        let synced = 0;
        let delivered = 0;
        let rejected = 0;
        let unchanged = 0;
        let errs = 0;

        const updatedItems = prev.items.map((item) => {
          const liveCert = data?.find((c) => String(c.id) === String(item.id));
          if (!liveCert) return item;

          let itemStatus = item.status;
          let newStatus = liveCert.currentStatus || liveCert.status || item.newStatus || item.oldStatus;
          let errorReason = item.errorReason;

          if (liveCert.syncStatus === 'PROCESSING') {
            itemStatus = 'PROCESSING';
          } else if (liveCert.syncStatus === 'COMPLETED') {
            itemStatus = 'SUCCESS';
            newStatus = liveCert.currentStatus || liveCert.status || newStatus;
          } else if (liveCert.syncStatus === 'ERROR') {
            itemStatus = 'ERROR';
            errorReason = liveCert.syncError || 'Portal sync failed';
          } else if (liveCert.syncStatus === 'QUEUED') {
            itemStatus = 'PENDING';
          } else if (!liveCert.syncRequested && !liveCert.syncStatus && (item.status === 'PROCESSING' || item.status === 'PENDING')) {
            itemStatus = item.status;
          }

          if (itemStatus === 'SUCCESS') {
            synced++;
            if (newStatus?.includes('DELIVERED')) delivered++;
            else if (newStatus?.includes('REJECTED')) rejected++;
            
            // Check if status newly changed from oldStatus
            if (newStatus && newStatus !== item.oldStatus) {
              setNewlyUpdatedCertIds(prevSet => new Set([...prevSet, String(item.id)]));
            } else {
              unchanged++;
            }
          } else if (itemStatus === 'ERROR') {
            errs++;
          }

          return {
            ...item,
            cert: liveCert,
            newStatus,
            status: itemStatus,
            errorReason
          };
        });

        // Strictly verify that ALL items have reached terminal state AND count equals total
        const allDone = updatedItems.length > 0 && 
                        (synced + errs >= prev.totalCount) && 
                        updatedItems.every(i => i.status === 'SUCCESS' || i.status === 'ERROR');

        return {
          ...prev,
          items: updatedItems,
          syncedCount: synced,
          deliveredCount: delivered,
          rejectedCount: rejected,
          unchangedCount: unchanged,
          errorCount: errs,
          step: allDone ? 'SUCCESS' : prev.step
        };
      });
    }, currentClientId);
    checkLocalEngine();

    // Auto-Safety Watchdog: Only timeout a certificate that is actively stuck in PROCESSING for > 90s (never cancel QUEUED items waiting in line)
    const watchdogInterval = setInterval(() => {
      const now = Date.now();
      setCertificates(prevCerts => {
        const stuckList = prevCerts.filter(c => {
          if (c.syncStatus !== 'PROCESSING') return false;
          const reqTime = c.syncStartedAt || c.syncRequestedAt;
          if (!reqTime) return false;
          const diffMs = now - new Date(reqTime).getTime();
          return diffMs > 90000; // 90 seconds timeout for active PROCESSING only
        });

        if (stuckList.length > 0) {
          console.warn(`⏱️ [Watchdog] Detected ${stuckList.length} stuck PROCESSING sync request(s) exceeding 90s timeout. Auto-resolving...`);
          stopAllCertificateSyncOnFirebase(stuckList.map(s => s.id)).catch(() => null);
        }
        return prevCerts;
      });
    }, 15000);

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
      clearInterval(watchdogInterval);
    };
  }, [currentClientId]);

  const checkLocalEngine = async () => {
    setIsCheckingEngine(true);
    try {
      // Ping local agent helper port 5000 /api/health with a quick 4-second timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);
      const res = await fetch('http://localhost:5000/api/health', {
        method: 'GET',
        mode: 'cors',
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && data.hwid) {
          localStorage.setItem('LOCAL_ENGINE_HWID', data.hwid.toUpperCase());
        }
        setEngineStatus('ONLINE');

        // Auto-sync Jharsewa credentials to local engine SQLite DB if saved in browser localStorage
        try {
          const savedCreds = localStorage.getItem('JHARSEWA_CLIENT_CREDS');
          if (savedCreds) {
            const parsed = JSON.parse(savedCreds);
            if (parsed?.userId && parsed?.password) {
              fetch('http://localhost:5000/api/settings/jharsewa-credentials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username: parsed.userId.trim(), password: parsed.password.trim() })
              }).catch(() => null);
            }
          }
        } catch (eSync) {}

        return true;
      } else {
        setEngineStatus('OFFLINE');
        return false;
      }
    } catch (err) {
      setEngineStatus('OFFLINE');
      return false;
    } finally {
      setIsCheckingEngine(false);
    }
  };

  useEffect(() => {
    setCategories(getActiveCategories());
  }, [activeTab]);

  const showToast = (type, title, message) => {
    setToast({ type, title, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadCertificates = async () => {
    try {
      const data = await fetchCertificatesFromFirebase(currentClientId);
      setCertificates(data || []);
    } catch (err) {
      console.error('Error loading certificates:', err);
    }
  };

  const handleOpenAddModal = (defaultType = 'JHIC') => {
    // 1. Strict Expiry Blocking: Block new entry if license is expired
    if (isLicenseExpired) {
      showToast('error', 'License Expired', 'Aapka license expire ho chuka hai. Kripya license renew/upgrade karein!');
      setShowExpiredModal(true);
      return;
    }

    // Guard PAN Card services: Coming soon
    if (defaultType.startsWith('PAN')) {
      showToast('info', 'Service Coming Soon', 'PAN Card status service will be coming soon!');
      return;
    }

    // 2. Strict Free Trial Limit Check
    if (isTrialPlan && certificates.length >= 5) {
      setShowUpgradeModal(true);
      return;
    }

    const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).find(s => s.code === defaultType);
    const prefix = getDynamicRefPrefix(subObj ? subObj.prefix : `JHIC/${new Date().getFullYear()}/`, itemForm.entryDate);
    const fee = subObj ? subObj.defaultFee : 100;

    setApplicantInfo({ applicantName: '', mobile: '', address: '' });
    setItemForm({
      certType: defaultType,
      refNo: prefix,
      entryDate: new Date().toISOString().split('T')[0],
      totalFee: fee
    });
    setDraftList([]);
    setPaidAmountInput(fee);
    setIsEntryModalOpen(true);
  };

  const handleItemCertTypeChange = (code) => {
    const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).find(s => s.code === code);
    const prefix = getDynamicRefPrefix(subObj ? subObj.prefix : `JHIC/${new Date().getFullYear()}/`, itemForm.entryDate);
    const fee = subObj ? subObj.defaultFee : 100;

    setItemForm(prev => ({
      ...prev,
      certType: code,
      refNo: prefix,
      totalFee: fee
    }));
  };

  const handleAddToList = () => {
    if (isTrialPlan && (certificates.length + draftList.length >= 5)) {
      showToast('error', 'Trial Limit Reached', 'Free Trial allows maximum 5 certificate entries only. Please upgrade your plan.');
      setShowUpgradeModal(true);
      return;
    }

    if (!itemForm.refNo || !itemForm.refNo.trim()) {
      showToast('error', 'Reference Number Required', 'Please enter Reference Number before adding to list');
      return;
    }

    const fee = parseFloat(itemForm.totalFee) || 0;
    const newItem = {
      id: String(Date.now() + Math.random()),
      certType: itemForm.certType,
      refNo: itemForm.refNo.trim().toUpperCase(),
      entryDate: itemForm.entryDate,
      totalFee: fee
    };

    const newDrafts = [...draftList, newItem];
    setDraftList(newDrafts);

    const grandTotal = newDrafts.reduce((sum, item) => sum + item.totalFee, 0);
    setPaidAmountInput(grandTotal);

    const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).find(s => s.code === itemForm.certType);
    setItemForm(prev => ({
      ...prev,
      refNo: getDynamicRefPrefix(subObj ? subObj.prefix : `JHIC/${new Date().getFullYear()}/`)
    }));
  };

  const handleRemoveFromList = (id) => {
    const newDrafts = draftList.filter(item => item.id !== id);
    setDraftList(newDrafts);
    const grandTotal = newDrafts.reduce((sum, item) => sum + item.totalFee, 0);
    setPaidAmountInput(grandTotal);
  };

  const handleResetForm = () => {
    const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).find(s => s.code === 'JHIC');
    setApplicantInfo({ applicantName: '', mobile: '', address: '' });
    setItemForm({
      certType: 'JHIC',
      refNo: getDynamicRefPrefix(subObj ? subObj.prefix : `JHIC/${new Date().getFullYear()}/`),
      entryDate: new Date().toISOString().split('T')[0],
      totalFee: 100
    });
    setDraftList([]);
    setPaidAmountInput(100);
  };

  const getShopProfileDetails = () => {
    const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('CLIENT_PROFILE_DETAILS') : null;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.clientName) return parsed;
      } catch (e) {}
    }
    return {
      clientName: clientData?.clientName || 'Apna Digital Hub - Certificate Management',
      ownerName: clientData?.ownerName || 'CSC Partner',
      phone: clientData?.phone || '8210212926',
      address: clientData?.address || 'Main Road, CSC Digital Center, Ranchi, Jharkhand'
    };
  };

  const sendStatusUpdateWhatsApp = async (cert, customStatus, targetTemplateKey = null) => {
    // Strict Expiry Rule: Block all WhatsApp status update dispatches if license is expired
    if (isLicenseExpired) {
      console.warn('⚠️ WhatsApp dispatch skipped: Client subscription license has EXPIRED.');
      return false;
    }

    if (!cert || !cert.mobile) return false;
    const profile = getShopProfileDetails();
    const fullCertName = getCertFullDisplayName(cert.certType);
    const statusToUse = customStatus || cert.currentStatus || 'INITIATED';

    // Map status to template key
    let targetKey = targetTemplateKey || 'STATUS_UNDER_PROCESS';
    if (!targetTemplateKey) {
      const s = String(statusToUse).toUpperCase();
      if (s === 'INITIATED') targetKey = 'INITIAL_RECEIPT';
      else if (s.includes('DELIVERED')) targetKey = s.includes('SDO') ? 'STATUS_SDO_DELIVERED' : 'STATUS_DELIVERED';
      else if (s.includes('REJECTED')) targetKey = 'STATUS_REJECTED';
      else if (s.includes('RK_WAITING') || s.includes('RK')) targetKey = 'STATUS_RK_WAITING';
      else if (s.includes('SDO_WAITING')) targetKey = 'STATUS_SDO_WAITING';
      else if (s.includes('CI_WAITING')) targetKey = 'STATUS_CI_WAITING';
      else if (s.includes('CO_WAITING')) targetKey = 'STATUS_CO_WAITING';
      else if (s.includes('CI_UNDER_PROCESS') || s.includes('CI')) targetKey = 'STATUS_CI_UNDER_PROCESS';
      else if (s.includes('CO_UNDER_PROCESS') || s.includes('CO')) targetKey = 'STATUS_CO_UNDER_PROCESS';
      else if (s.includes('SDO_UNDER_PROCESS') || s.includes('SDO')) targetKey = 'STATUS_SDO_UNDER_PROCESS';
    }

    // Find custom template configured by user in Message Master
    const matchedTemplate = waTemplates.find(t => t.templateKey === targetKey);

    let messageText = '';
    const formattedDate = formatDateDDMMYYYY(cert.entryDate || new Date());
    if (matchedTemplate && matchedTemplate.messageText) {
      const duesVal = Number(cert.duesAmount || (cert.totalFee - cert.paidAmount) || 0);
      const duesLine = duesVal > 0 ? `\nबकाया राशि (Dues): ₹${duesVal}` : '';
      messageText = matchedTemplate.messageText
        .replace(/\{applicantName\}/g, cert.applicantName || 'Applicant')
        .replace(/\{refNo\}/g, cert.refNo || '')
        .replace(/\{certType\}/g, fullCertName)
        .replace(/\{entryDate\}/g, formattedDate)
        .replace(/\{currentStatus\}/g, statusToUse)
        .replace(/\{duesLine\}/g, duesLine);
    } else {
      // Standard 4-Line Common Header Fallback
      messageText = `*APNA DIGITAL HUB*
(A Part of Gattu Computer Works)
LIC Building, Khesmi, Gomoh, Dhanbad
Contact: 7781931880
------------------------------------
📄 रेफरेंस नंबर: *${cert.refNo}*
👤 आवेदक का नाम: *${cert.applicantName}*
📜 प्रमाण पत्र का प्रकार: *${fullCertName}*
📅 आवेदन तिथि: *${formattedDate}*
🔄 अद्यतन स्थिति (Status): *${statusToUse}*
💰 बकाया राशि (Dues): *₹${cert.duesAmount || 0}*

किसी प्रकार के अपडेट पर आपको सूचित किया जाएगा। धन्यवाद!`;
    }

    try {
      let res;
      try {
        res = await axios.post('http://localhost:5000/api/whatsapp/test-message', {
          mobile: cert.mobile,
          message: messageText
        });
      } catch (lErr) {
        res = await axios.post('/api/whatsapp/test-message', {
          mobile: cert.mobile,
          message: messageText
        });
      }
      return res?.data?.success || false;
    } catch (err) {
      console.error('Auto WhatsApp status update error:', err);
      return false;
    }
  };

  const handleSaveCertificate = async (e) => {
    e.preventDefault();

    if (isLicenseExpired) {
      setIsEntryModalOpen(false);
      showToast('error', 'License Expired', 'Aapka license expire ho chuka hai. Kripya license renew/upgrade karein!');
      setShowExpiredModal(true);
      return;
    }

    if (!applicantInfo.applicantName.trim()) {
      showToast('error', 'Applicant Name Required', 'Please enter Applicant Name');
      return;
    }
    if (!applicantInfo.mobile.trim()) {
      showToast('error', 'Mobile Required', 'Please enter WhatsApp Mobile Number');
      return;
    }

    let itemsToSave = [...draftList];

    if (itemsToSave.length === 0) {
      if (itemForm.refNo && itemForm.refNo.trim()) {
        itemsToSave.push({
          id: String(Date.now()),
          certType: itemForm.certType,
          refNo: itemForm.refNo.trim().toUpperCase(),
          entryDate: itemForm.entryDate,
          totalFee: parseFloat(itemForm.totalFee) || 0
        });
      } else {
        showToast('error', 'No Certificates Added', 'Please add at least one certificate item to list');
        return;
      }
    }

    // Strict Free Trial Limit Check: Maximum 5 entries allowed
    if (isTrialPlan) {
      const currentCount = certificates.length;
      if (currentCount >= 5 || (currentCount + itemsToSave.length > 5)) {
        setIsEntryModalOpen(false);
        showToast('error', 'Trial Limit Exceeded', `Free Trial allows only 5 demo entries. You have already saved ${currentCount} entries. Please upgrade!`);
        setShowUpgradeModal(true);
        return;
      }
    }

    try {
      const grandTotalFee = itemsToSave.reduce((sum, item) => sum + (parseFloat(item.totalFee) || 0), 0);
      const totalPaid = parseFloat(paidAmountInput) || 0;

      const savedPayloads = [];
      for (let i = 0; i < itemsToSave.length; i++) {
        const item = itemsToSave[i];
        const itemPaid = itemsToSave.length === 1 
          ? totalPaid 
          : Math.round((item.totalFee / (grandTotalFee || 1)) * totalPaid);
        const itemDues = Math.max(0, item.totalFee - itemPaid);

        const payload = {
          id: item.id || String(Date.now() + i),
          refNo: item.refNo.trim().toUpperCase(),
          applicantName: applicantInfo.applicantName.trim(),
          mobile: applicantInfo.mobile.trim(),
          address: applicantInfo.address ? applicantInfo.address.trim() : '',
          certType: item.certType,
          entryDate: item.entryDate,
          currentStatus: 'INITIATED',
          additionalCharge: 0,
          totalFee: item.totalFee,
          paidAmount: itemPaid,
          duesAmount: itemDues,
          clientId: currentClientId,
          clientPhone: clientData?.phone || currentClientId,
          updatedAt: new Date().toISOString()
        };

        await saveCertificateToFirebase(payload);
        savedPayloads.push(payload);
      }

      // Automatic WhatsApp Receipt: Send 1 SINGLE combined message when multiple certificates are added together
      if (!isLicenseExpired && savedPayloads.length === 1) {
        sendStatusUpdateWhatsApp(savedPayloads[0], 'INITIATED', 'INITIAL_RECEIPT');
      } else if (!isLicenseExpired && savedPayloads.length > 1) {
        const first = savedPayloads[0];
        const totalFeeSum = savedPayloads.reduce((sum, p) => sum + (Number(p.totalFee) || 0), 0);
        const totalPaidSum = savedPayloads.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
        const totalDuesSum = savedPayloads.reduce((sum, p) => sum + (Number(p.duesAmount) || 0), 0);
        const formattedDate = formatDateDDMMYYYY(first.entryDate || new Date());
        const listLines = savedPayloads.map((p, idx) =>
          `${idx + 1}. *${getCertFullDisplayName(p.certType)}* — Ref: ${p.refNo}`
        ).join('\n');
        const duesLine = totalDuesSum > 0 ? `\n💰 कुल बकाया राशि (Total Dues): *₹${totalDuesSum}*` : '';
        const combinedMessage = `*APNA DIGITAL HUB*
(A Part of Gattu Computer Works)
LIC Building, Khesmi, Gomoh, Dhanbad
Contact: 7781931880
------------------------------------
👤 आवेदक का नाम: *${first.applicantName}*
📅 आवेदन तिथि: *${formattedDate}*
🔄 स्थिति (Status): *INITIATED*

📜 *दर्ज किए गए प्रमाण पत्र (${savedPayloads.length}):*
${listLines}

💵 कुल शुल्क: *₹${totalFeeSum}* | जमा: *₹${totalPaidSum}*${duesLine}

किसी प्रकार के अपडेट पर आपको सूचित किया जाएगा। धन्यवाद!`;
        axios.post('http://localhost:5000/api/whatsapp/test-message', {
          mobile: first.mobile,
          message: combinedMessage
        }).catch(() => {
          axios.post('/api/whatsapp/test-message', {
            mobile: first.mobile,
            message: combinedMessage
          }).catch(err => console.error('Combined WhatsApp error:', err));
        });
      }

      setIsEntryModalOpen(false);
      loadCertificates();
      showToast('success', 'Records Saved', `${itemsToSave.length} Certificate record(s) saved & WhatsApp status message sent!`);
    } catch (err) {
      showToast('error', 'Save Failed', err.message);
    }
  };

  const handleOpenViewModal = (cert) => {
    setViewingCert(cert);
  };

  const handleOpenEditModal = (cert) => {
    if (isLicenseExpired) {
      showToast('error', 'License Expired', 'Aapka license expire ho chuka hai. Expired plan me edit allow nahi hai!');
      setShowExpiredModal(true);
      return;
    }
    setEditingCert(cert);
    let initialDate = new Date().toISOString().split('T')[0];
    if (cert.entryDate) {
      try {
        const d = new Date(cert.entryDate);
        if (!isNaN(d.getTime())) {
          initialDate = d.toISOString().split('T')[0];
        } else if (typeof cert.entryDate === 'string' && cert.entryDate.match(/^\d{4}-\d{2}-\d{2}/)) {
          initialDate = cert.entryDate.slice(0, 10);
        }
      } catch (e) {}
    }
    setEditFormData({
      id: cert.id,
      refNo: cert.refNo || '',
      applicantName: cert.applicantName || '',
      mobile: cert.mobile || '',
      address: cert.address || '',
      certType: cert.certType || 'JHIC',
      entryDate: initialDate,
      currentStatus: cert.currentStatus || 'INITIATED',
      totalFee: cert.totalFee || 100,
      paidAmount: cert.paidAmount || 100
    });
  };

  const handleSaveEditCertificate = async (e) => {
    e.preventDefault();
    if (isLicenseExpired) {
      setEditingCert(null);
      showToast('error', 'License Expired', 'Aapka license expire ho chuka hai. Expired plan me update allow nahi hai!');
      setShowExpiredModal(true);
      return;
    }
    try {
      const total = parseFloat(editFormData.totalFee) || 0;
      const paid = parseFloat(editFormData.paidAmount) || 0;
      const dues = Math.max(0, total - paid);

      const payload = {
        ...editFormData,
        refNo: editFormData.refNo.trim().toUpperCase(),
        applicantName: editFormData.applicantName.trim(),
        mobile: editFormData.mobile.trim(),
        address: editFormData.address ? editFormData.address.trim() : '',
        totalFee: total,
        paidAmount: paid,
        duesAmount: dues,
        clientId: editFormData.clientId || currentClientId,
        clientPhone: editFormData.clientPhone || clientData?.phone || currentClientId,
        updatedAt: new Date().toISOString()
      };

      await saveCertificateToFirebase(payload);
      
      // Auto WhatsApp Status Update Notification on Edit
      sendStatusUpdateWhatsApp(payload);

      setEditingCert(null);
      loadCertificates();
      showToast('success', 'Entry Updated', `Certificate ${payload.refNo} updated & WhatsApp notification sent!`);
    } catch (err) {
      showToast('error', 'Update Failed', err.message);
    }
  };

  const [isSyncingAll, setIsSyncingAll] = useState(false);

  const handleExportCSV = () => {
    if (filteredCertificates.length === 0) {
      showToast('info', 'No Data', 'No certificate records to export');
      return;
    }

    const headers = ['Ref No', 'Applicant Name', 'Mobile', 'Address', 'Cert Type', 'Entry Date', 'Status', 'Total Fee', 'Paid Amount', 'Dues Amount'];
    const rows = filteredCertificates.map(c => [
      `"${c.refNo || ''}"`,
      `"${c.applicantName || ''}"`,
      `"${c.mobile || ''}"`,
      `"${c.address || ''}"`,
      `"${c.certType || ''}"`,
      `"${formatDateDDMMYYYY(c.entryDate)}"`,
      `"${c.currentStatus || 'INITIATED'}"`,
      c.totalFee || 0,
      c.paidAmount || 0,
      c.duesAmount || 0
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `certificates_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    showToast('success', 'Data Downloaded', `${filteredCertificates.length} certificate record(s) exported to CSV!`);
  };

  const triggerCsvDownload = (certList, isBulk = false) => {
    try {
      const headers = ['Srl No', 'ID', 'Reference No', 'Date', 'Current Status', 'Applicant Name'];
      const rows = certList.map((c, i) => [
        `"${i + 1}"`,
        `"${c.id || ''}"`,
        `"${c.refNo || ''}"`,
        `"${c.entryDate ? new Date(c.entryDate).toISOString().split('T')[0] : ''}"`,
        `"${c.currentStatus || 'INITIATED'}"`,
        `"${c.applicantName || ''}"`
      ]);
      const csvString = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
      const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', isBulk ? `sync_bulk_${Date.now()}.csv` : `sync_${(certList[0]?.refNo || 'cert').replace(/\//g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error('CSV trigger creation error:', e);
    }
  };

  // Sync Current Filtered List Handler
  const handleSyncFilteredList = async () => {
    // 0. Verify Jharsewa Credentials in Profile
    const savedCreds = localStorage.getItem('JHARSEWA_CLIENT_CREDS');
    let hasCreds = false;
    if (savedCreds) {
      try {
        const parsed = JSON.parse(savedCreds);
        if (parsed?.userId?.trim() && parsed?.password?.trim()) {
          hasCreds = true;
        }
      } catch (e) {}
    }
    if (!hasCreds) {
      showToast('error', 'Jharsewa Login Missing', 'Jharsewa Login User ID aur Password missing hai! Kripya Profile Settings me credentials save karein.');
      return;
    }

    // 1. Verify Engine Connection First
    const isOnline = await checkLocalEngine();
    if (!isOnline) {
      showToast('error', 'Sync Engine Offline', 'Sync Engine Server Down / Not Connected! Local Engine port 5000 offline hai ya server down hai. Kripya Local Engine chalu karein.');
      return;
    }

    // Filter certificates visible in the current table/list that are pending
    const toSync = filteredCertificates.filter(c => !c.currentStatus || (!c.currentStatus.includes('DELIVERED') && !c.currentStatus.includes('REJECTED')));
    if (toSync.length === 0) {
      showToast('info', 'Nothing to Sync', 'Selected list me koi pending certificate nahi hai (sab deliver ya reject ho chuke hain).');
      return;
    }

    // Open Center Popup Modal for Sync List
    setBulkSyncModal({
      isOpen: true,
      step: 'CHECKING',
      totalCount: toSync.length,
      items: toSync.map(c => ({
        id: c.id,
        refNo: c.refNo,
        applicantName: c.applicantName,
        certType: c.certType,
        mobile: c.mobile,
        oldStatus: c.currentStatus || 'INITIATED',
        newStatus: null,
        status: 'PENDING',
        errorReason: null,
        cert: c
      })),
      syncedCount: 0,
      deliveredCount: 0,
      rejectedCount: 0,
      unchangedCount: 0,
      errorCount: 0
    });

    setIsSyncingAll(true);
    showToast('info', 'List Sync Queued', `Checking live status for ${toSync.length} certificate(s) from current list...`);

    try {
      const currentHwid = localStorage.getItem('LOCAL_ENGINE_HWID') || clientData?.hwid || localStorage.getItem('CLIENT_SYSTEM_HWID') || null;
      await requestBulkSyncOnFirebase(toSync.map(c => c.id), currentHwid);
    } catch (err) {
      console.error('List sync queue error:', err);
      showToast('error', 'Sync Queue Error', err.message);
      setBulkSyncModal(prev => ({
        ...prev,
        step: 'ERROR',
        errorReason: err.message
      }));
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleSyncAll = async () => {
    // 0. Verify Jharsewa Credentials in Profile
    const savedCreds = localStorage.getItem('JHARSEWA_CLIENT_CREDS');
    let hasCreds = false;
    if (savedCreds) {
      try {
        const parsed = JSON.parse(savedCreds);
        if (parsed?.userId?.trim() && parsed?.password?.trim()) {
          hasCreds = true;
        }
      } catch (e) {}
    }
    if (!hasCreds) {
      showToast('error', 'Jharsewa Login Missing', 'Jharsewa Login User ID aur Password missing hai! Kripya Profile Settings me credentials save karein.');
      setBulkSyncModal({
        isOpen: true,
        step: 'ERROR',
        totalCount: 0,
        items: [],
        syncedCount: 0,
        deliveredCount: 0,
        rejectedCount: 0,
        unchangedCount: 0,
        errorCount: 0,
        errorReason: 'Jharsewa Login User ID aur Password missing hai! Kripya Profile Settings me credentials enter karein.'
      });
      return;
    }

    // 1. Verify Engine Connection First
    const isOnline = await checkLocalEngine();
    if (!isOnline) {
      setBulkSyncModal({
        isOpen: true,
        step: 'ENGINE_OFFLINE',
        totalCount: 0,
        items: [],
        syncedCount: 0,
        deliveredCount: 0,
        rejectedCount: 0,
        unchangedCount: 0,
        errorCount: 0,
        errorReason: 'Sync Engine Server Down / Not Connected! Local Engine port 5000 offline hai ya server down hai. Kripya Local Engine chalu karein.'
      });
      return;
    }

    const toSync = certificates.filter(c => !c.currentStatus || (!c.currentStatus.includes('DELIVERED') && !c.currentStatus.includes('REJECTED')));
    if (toSync.length === 0) {
      showToast('info', 'Nothing to Sync', 'All certificate records are already delivered or finalized.');
      return;
    }

    // Open Center Popup Modal for Bulk Sync
    setBulkSyncModal({
      isOpen: true,
      step: 'CHECKING',
      totalCount: toSync.length,
      items: toSync.map(c => ({
        id: c.id,
        refNo: c.refNo,
        applicantName: c.applicantName,
        certType: c.certType,
        mobile: c.mobile,
        oldStatus: c.currentStatus || 'INITIATED',
        newStatus: null,
        status: 'PENDING',
        errorReason: null,
        cert: c
      })),
      syncedCount: 0,
      deliveredCount: 0,
      rejectedCount: 0,
      unchangedCount: 0,
      errorCount: 0
    });

    setIsSyncingAll(true);
    showToast('info', 'Bulk Sync Queued', `Checking live status for ${toSync.length} certificate(s)...`);

    try {
      // 100% Cloud-Driven Firebase Queue (Works seamlessly from Render HTTPS & Mobile!)
      // Background worker uses FIFO sequential queue so zero collisions happen.
      const currentHwid = localStorage.getItem('LOCAL_ENGINE_HWID') || clientData?.hwid || localStorage.getItem('CLIENT_SYSTEM_HWID') || null;
      await requestBulkSyncOnFirebase(toSync.map(c => c.id), currentHwid);
    } catch (err) {
      console.error('Bulk sync queue error:', err);
      showToast('error', 'Sync Queue Error', err.message);
      setBulkSyncModal(prev => ({
        ...prev,
        step: 'ERROR',
        errorReason: err.message
      }));
    } finally {
      setIsSyncingAll(false);
    }
  };

  const handleSyncSingle = async (cert) => {
    // 0. Verify Jharsewa Credentials in Profile
    const savedCreds = localStorage.getItem('JHARSEWA_CLIENT_CREDS');
    let hasCreds = false;
    if (savedCreds) {
      try {
        const parsed = JSON.parse(savedCreds);
        if (parsed?.userId?.trim() && parsed?.password?.trim()) {
          hasCreds = true;
        }
      } catch (e) {}
    }
    if (!hasCreds) {
      showToast('error', 'Jharsewa Login Missing', 'Jharsewa Login User ID aur Password missing hai! Kripya Profile Settings me credentials save karein.');
      setSyncStatusModal({
        isOpen: true,
        certId: cert.id,
        cert,
        refNo: cert.refNo,
        applicantName: cert.applicantName,
        certType: cert.certType,
        mobile: cert.mobile,
        oldStatus: cert.currentStatus || 'INITIATED',
        newStatus: null,
        step: 'ERROR',
        errorReason: 'Jharsewa Login User ID aur Password missing hai! Kripya Profile Settings me credentials enter karein.'
      });
      return;
    }

    // 1. Verify Engine Connection First
    const isOnline = await checkLocalEngine();
    if (!isOnline) {
      setSyncStatusModal({
        isOpen: true,
        certId: cert.id,
        cert,
        refNo: cert.refNo,
        applicantName: cert.applicantName,
        certType: cert.certType,
        mobile: cert.mobile,
        oldStatus: cert.currentStatus || 'INITIATED',
        newStatus: null,
        step: 'ENGINE_OFFLINE',
        errorReason: 'Sync Engine Server Down / Not Connected! Local Engine port 5000 offline hai ya server down hai. Kripya Local Engine chalu karein.'
      });
      return;
    }

    try {
      setSyncingId(cert.id);
      
      // Open Nice Center Popup Modal in CHECKING state
      setSyncStatusModal({
        isOpen: true,
        certId: cert.id,
        cert,
        refNo: cert.refNo,
        applicantName: cert.applicantName,
        certType: cert.certType,
        mobile: cert.mobile,
        oldStatus: cert.currentStatus || 'INITIATED',
        newStatus: null,
        step: 'CHECKING',
        errorReason: null
      });

      // Direct Cloud Firestore Queue Request (Works from ANY online device/mobile & local daemon)
      const currentHwid = localStorage.getItem('LOCAL_ENGINE_HWID') || clientData?.hwid || localStorage.getItem('CLIENT_SYSTEM_HWID') || null;
      await requestCertificateSyncOnFirebase(cert.id, currentHwid);
    } catch (err) {
      console.error('Sync error:', err);
      setSyncStatusModal(prev => {
        if (prev?.certId === cert.id && prev?.step === 'CHECKING') {
          return {
            ...prev,
            step: 'ERROR',
            errorReason: err.response?.data?.error || err.message || 'Portal connection timed out. Please verify local engine.'
          };
        }
        return prev;
      });
    } finally {
      setTimeout(() => setSyncingId(null), 3000);
    }
  };

  // Stop All Running Syncs Handler
  const handleStopAllSync = async () => {
    // Collect all certificates currently queued, processing, or in error/stuck state
    const activeSyncingCerts = certificates.filter(c => c.syncRequested || c.syncStatus === 'QUEUED' || c.syncStatus === 'PROCESSING' || c.syncStatus === 'STOPPED' || c.syncStatus === 'ERROR');
    const idsToStop = activeSyncingCerts.map(c => c.id);

    // 1. Immediate UI local reset (Closes all modals & stops loading spinners)
    setSyncingId(null);
    setIsSyncingAll(false);
    setSyncStatusModal(prev => ({ ...prev, isOpen: false }));
    setBulkSyncModal(prev => ({ ...prev, isOpen: false }));

    // 2. Kill local engine browser & flush background queue
    try {
      fetch('http://localhost:5000/api/certificates/stop-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).catch(() => null);
    } catch (eKill) {}

    // 3. Clean Reset on Firebase Cloud (Clears syncStatus & syncRequested so next sync is 100% fresh)
    if (idsToStop.length > 0) {
      showToast('info', 'Stopping Sync...', `Running sync process kill karke ${idsToStop.length} certificate(s) ka rasta clear kiya ja raha hai...`);
      await stopAllCertificateSyncOnFirebase(idsToStop);
      showToast('success', 'Sync Process Killed', 'Sync process kill ho gaya aur rasta clear ho gaya! Ab aap naya sync shuru kar sakte hain.');
    } else {
      showToast('info', 'Sync Reset', 'Koi running sync active nahi tha. Status fresh reset kar diya gaya.');
    }
  };

  const handleDeleteCertificate = async (id, refNo) => {
    if (isLicenseExpired) {
      showToast('error', 'License Expired', 'Aapka license expire ho chuka hai. Expired plan me delete allow nahi hai!');
      setShowExpiredModal(true);
      return;
    }
    if (!window.confirm(`Are you sure you want to delete certificate ${refNo}?`)) return;
    try {
      await deleteCertificateFromFirebase(id);
      loadCertificates();
      showToast('info', 'Record Deleted', `Certificate ${refNo} removed.`);
    } catch (err) {
      showToast('error', 'Delete Failed', err.message);
    }
  };

  // Stats
  const totalRecords = certificates.length;
  const deliveredCount = certificates.filter(c => c.currentStatus && c.currentStatus.includes('DELIVERED')).length;
  const rejectedCount = certificates.filter(c => c.currentStatus && c.currentStatus.includes('REJECTED')).length;
  const underProcessCount = Math.max(0, totalRecords - deliveredCount - rejectedCount);
  const totalFees = certificates.reduce((sum, c) => sum + (parseFloat(c.totalFee) || 0), 0);
  const totalDues = certificates.reduce((sum, c) => sum + (parseFloat(c.duesAmount) || 0), 0);

  const getCategoryRecordCount = (catId) => {
    if (catId === 'ALL') return certificates.length;
    const catObj = CERTIFICATE_CATEGORIES.find(cat => cat.id === catId);
    if (!catObj) return 0;
    const subCodes = catObj.subServices.map(s => s.code);
    return certificates.filter(c => subCodes.includes(c.certType)).length;
  };

  const sendHandedOverWhatsApp = (cert) => {
    if (isLicenseExpired || !cert || !cert.mobile) return;
    const fullCertName = getCertFullDisplayName(cert.certType);
    const formattedDate = formatDateDDMMYYYY(new Date());
    const messageText = `*APNA DIGITAL HUB*
(A Part of Gattu Computer Works)
LIC Building, Khesmi, Gomoh, Dhanbad
Contact: 7781931880
------------------------------------
📄 रेफरेंस नंबर: *${cert.refNo}*
👤 आवेदक का नाम: *${cert.applicantName}*
📜 प्रमाण पत्र का प्रकार: *${fullCertName}*
📅 वितरण तिथि: *${formattedDate}*

✅ आपका प्रमाण पत्र *"${fullCertName}"* (Ref: *${cert.refNo}*) आपको *सफलतापूर्वक प्रदान कर दिया गया है।*

हमें सेवा का अवसर देने के लिए धन्यवाद!`;

    axios.post('http://localhost:5000/api/whatsapp/test-message', {
      mobile: cert.mobile,
      message: messageText
    }).catch(() => {
      axios.post('/api/whatsapp/test-message', {
        mobile: cert.mobile,
        message: messageText
      }).catch(err => console.error('Handed over WhatsApp error:', err));
    });
  };

  // Load list of locally cached PDFs from backend so green tick marks are 100% accurate
  const refreshDownloadedFiles = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/certificates/downloaded-list');
      if (res?.data?.success && Array.isArray(res.data.files)) {
        setDownloadedFiles(res.data.files);
      }
    } catch (e) {}
  };

  useEffect(() => {
    refreshDownloadedFiles();
    const poll = setInterval(async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/certificates/auto-download-status');
        if (res?.data?.success) {
          setIsDownloadEngineOnline(true);
          setAutoDlStatus({
            activeRefNo: res.data.activeRefNo || null,
            queuedRefNos: Array.isArray(res.data.queuedRefNos) ? res.data.queuedRefNos : []
          });
        }
        refreshDownloadedFiles();
      } catch (e) {
        setIsDownloadEngineOnline(false);
      }
    }, 3000);
    return () => clearInterval(poll);
  }, []);

  // Only enqueue background auto-downloads when user explicitly clicks "Start Auto-DL"
  useEffect(() => {
    if (!isAutoDlEnabled || !isDownloadEngineOnline) return;
    if (!certificates || certificates.length === 0) return;
    const missingDelivered = certificates
      .filter(c => c.currentStatus && String(c.currentStatus).toUpperCase().includes('DELIVERED') && !isCertDownloaded(c))
      .sort((a, b) => {
        const dateA = a.entryDate ? new Date(a.entryDate).getTime() : 0;
        const dateB = b.entryDate ? new Date(b.entryDate).getTime() : 0;
        return dateB - dateA;
      })
      .map(c => ({ refNo: c.refNo, applicantName: c.applicantName, entryDate: c.entryDate }));
    if (missingDelivered.length === 0) return;
    axios.post('http://localhost:5000/api/certificates/enqueue-auto-downloads', { items: missingDelivered }).catch(() => null);
  }, [isAutoDlEnabled, isDownloadEngineOnline, certificates.length, downloadedFiles.length]);

  const handleToggleAutoDownload = async () => {
    if (isAutoDlEnabled || autoDlStatus.activeRefNo || autoDlStatus.queuedRefNos.length > 0) {
      setIsAutoDlEnabled(false);
      setAutoDlStatus({ activeRefNo: null, queuedRefNos: [] });
      try {
        await axios.post('http://localhost:5000/api/certificates/stop-auto-downloads');
        showToast('info', 'Auto-Download Stopped', 'Background download ruk gaya hai aur Jharsewa session logout/close ho gaya.');
      } catch (e) {
        showToast('info', 'Auto-Download Stopped', 'Background download queue band kar di gayi hai.');
      }
    } else {
      if (!isDownloadEngineOnline) {
        showToast('error', 'Engine Offline', 'Pehle Local Backend Engine chalu karein.');
        return;
      }
      setIsAutoDlEnabled(true);
      showToast('success', 'Auto-Download Started', 'Missing DELIVERED PDFs ab background mein ek line se download hongi.');
    }
  };

  const isCertDownloaded = (cert) => {
    if (!cert) return false;
    if (cert.pdfDownloaded) return true;
    const safeRef = String(cert.refNo || '').trim().replace(/[\\/:*?"<>|]+/g, '_');
    return Boolean(safeRef && downloadedFiles.some(f => f.includes(safeRef)));
  };

  const handleDownloadCertPdf = async (cert, inline = false) => {
    const safeApplicant = String(cert.applicantName || 'Certificate').replace(/[\\/:*?"<>|]+/g, ' ').trim();
    const safeRef = String(cert.refNo || '').trim().replace(/[\\/:*?"<>|]+/g, '_');
    const fileName = `${safeApplicant}_${safeRef}.pdf`;

    setDownloadPdfModal({
      isOpen: true,
      step: 'DOWNLOADING',
      applicantName: cert.applicantName || '',
      refNo: cert.refNo || '',
      fileName,
      errorReason: '',
      blobUrl: null,
      cert
    });

    try {
      const res = await axios.post('http://localhost:5000/api/certificates/download-pdf', {
        refNo: cert.refNo,
        applicantName: cert.applicantName,
        entryDate: cert.entryDate,
        inline,
        asJson: true
      });

      if (!res?.data?.success || !res?.data?.base64Pdf) {
        throw new Error(res?.data?.error || 'Server ne valid PDF file return nahi ki.');
      }

      const returnedFileName = res.data.fileName || fileName;
      const binaryStr = atob(res.data.base64Pdf);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }

      const blob = new Blob([bytes], { type: 'application/pdf' });
      const headerText = await blob.slice(0, 5).text();
      if (!headerText.startsWith('%PDF')) {
        throw new Error('Download hui file valid PDF nahi hai. Kripya Jharsewa login aur Local Engine check karein.');
      }
      const blobUrl = URL.createObjectURL(blob);

      // Refresh local downloaded list & persist pdfDownloaded flag in Firebase
      setDownloadedFiles(prev => prev.includes(returnedFileName) ? prev : [...prev, returnedFileName]);
      if (!cert.pdfDownloaded) {
        const updatedCert = {
          ...cert,
          pdfDownloaded: true,
          pdfFileName: fileName,
          pdfDownloadedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        setCertificates(prev => prev.map(c => String(c.id) === String(cert.id) ? updatedCert : c));
        saveCertificateToFirebase(updatedCert).catch(() => null);
      }

      if (inline) {
        const win = window.open(blobUrl, '_blank');
        if (win) {
          win.addEventListener('load', () => {
            try { win.print(); } catch (e) {}
          });
        }
      } else {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }

      setDownloadPdfModal(prev => ({
        ...prev,
        step: 'SUCCESS',
        blobUrl
      }));
    } catch (err) {
      let errMsg = err?.response?.data?.error || err.message || 'Certificate PDF download nahi ho saka.';
      if (err?.response?.data instanceof Blob) {
        try {
          const txt = await err.response.data.text();
          const parsed = JSON.parse(txt);
          if (parsed?.error) errMsg = parsed.error;
        } catch (e) {}
      }
      setDownloadPdfModal(prev => ({
        ...prev,
        step: 'ERROR',
        errorReason: errMsg
      }));
    }
  };

  const handleToggleHandedOver = async (cert) => {
    const nextVal = !cert.handedOver;
    const duesVal = Number(cert.duesAmount ?? Math.max(0, (Number(cert.totalFee) || 0) - (Number(cert.paidAmount) || 0)));

    // If marking as Given and dues are pending, require clearing dues first
    if (nextVal && duesVal > 0) {
      setPendingHandoverCert(cert);
      return;
    }

    const updatedPayload = {
      ...cert,
      handedOver: nextVal,
      handedOverAt: nextVal ? new Date().toISOString() : null,
      updatedAt: new Date().toISOString()
    };
    try {
      setCertificates(prev => prev.map(c => String(c.id) === String(cert.id) ? updatedPayload : c));
      await saveCertificateToFirebase(updatedPayload);
      if (nextVal) {
        sendHandedOverWhatsApp(updatedPayload);
        showToast('success', 'Moved to Handed Over', `${cert.applicantName} (${cert.refNo}) ko Delivered/Handed Over page par bhej diya gaya & WhatsApp message bhej diya!`);
      } else {
        showToast('info', 'Restored to Dashboard', `${cert.applicantName} (${cert.refNo}) wapas main dashboard par aa gaya.`);
      }
    } catch (err) {
      showToast('error', 'Update Failed', err.message || 'Status update nahi ho saka.');
    }
  };

  const handleConfirmClearDuesAndHandover = async () => {
    if (!pendingHandoverCert) return;
    const cert = pendingHandoverCert;
    const totalFee = Number(cert.totalFee) || 0;
    const updatedPayload = {
      ...cert,
      paidAmount: totalFee,
      duesAmount: 0,
      handedOver: true,
      handedOverAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    try {
      setCertificates(prev => prev.map(c => String(c.id) === String(cert.id) ? updatedPayload : c));
      await saveCertificateToFirebase(updatedPayload);
      sendHandedOverWhatsApp(updatedPayload);
      setPendingHandoverCert(null);
      showToast('success', 'Dues Cleared & Handed Over', `${cert.applicantName} (${cert.refNo}) ka full payment clear karke Delivered Archive me bhej diya gaya & WhatsApp message bhej diya!`);
    } catch (err) {
      showToast('error', 'Update Failed', err.message || 'Payment clear nahi ho saka.');
    }
  };

  const handedOverCount = certificates.filter(c => c.handedOver === true).length;
  const rejectedListCount = certificates.filter(c => c.currentStatus && String(c.currentStatus).toUpperCase().includes('REJECTED')).length;

  // Filtered & Sorted List (Newest Entry First / Date Wise Descending)
  const filteredCertificates = certificates
    .filter(c => {
      const isRejectedCert = c.currentStatus && String(c.currentStatus).toUpperCase().includes('REJECTED');

      // Separate Main Dashboard vs Delivered/Handed Over Archive Page vs Rejected List Page
      if (showRejectedPage) {
        if (!isRejectedCert) return false;
      } else if (showHandedOverPage) {
        if (!c.handedOver) return false;
      } else {
        if (c.handedOver) return false;
        if (isRejectedCert && statusFilter !== 'REJECTED') return false;
      }

      const matchesSearch = 
        (c.refNo && c.refNo.toLowerCase().includes(search.toLowerCase())) ||
        (c.applicantName && c.applicantName.toLowerCase().includes(search.toLowerCase())) ||
        (c.mobile && c.mobile.includes(search));

      const matchesStatus = statusFilter === 'ALL' || (c.currentStatus && c.currentStatus.includes(statusFilter));
      
      let matchesCategory = true;
      if (categoryFilter !== 'ALL') {
        const catObj = CERTIFICATE_CATEGORIES.find(cat => cat.id === categoryFilter);
        if (catObj) {
          const subCodes = catObj.subServices.map(s => s.code);
          matchesCategory = subCodes.includes(c.certType);
        }
      }

      const matchesType = certTypeFilter === 'ALL' || c.certType === certTypeFilter;

      return matchesSearch && matchesStatus && matchesCategory && matchesType;
    })
    .sort((a, b) => {
      const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;

      const dateA = a.entryDate ? new Date(a.entryDate).getTime() : 0;
      const dateB = b.entryDate ? new Date(b.entryDate).getTime() : 0;
      if (dateA !== dateB) return dateB - dateA;

      return String(b.id || '').localeCompare(String(a.id || ''));
    });

  const getSubServiceCount = (code) => {
    return certificates.filter((c) => c.certType === code).length;
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 flex flex-col font-sans w-full">
      {/* Toast Notification - Highest z-index (z-[99999]) and placed at TOP-CENTER so it never hides behind modals */}
      {toast && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[99999] p-4 rounded-2xl border-2 shadow-2xl flex items-center gap-3 max-w-lg animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-auto backdrop-blur-md ${
          toast.type === 'error' ? 'bg-rose-50/95 border-rose-400 text-rose-900 shadow-rose-500/20' :
          toast.type === 'info' ? 'bg-sky-50/95 border-sky-400 text-sky-900 shadow-sky-500/20' :
          'bg-emerald-50/95 border-emerald-400 text-emerald-900 shadow-emerald-500/20'
        }`}>
          <div className="font-extrabold text-sm flex items-center gap-2">
            <span>{toast.title}:</span>
            <span className="font-semibold text-xs leading-relaxed">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Client Header - FULL PAGE WIDTH */}
      <header className="bg-gradient-to-r from-blue-700 via-indigo-700 to-violet-700 text-white shadow-lg sticky top-0 z-40 px-6 md:px-10 py-4 w-full">
        <div className="w-full flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSideMenuOpen(!isSideMenuOpen)}
              title="Open Navigation Menu"
              className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 transition flex items-center justify-center font-bold"
            >
              <MoreVertical className="w-5 h-5 text-yellow-300" />
            </button>
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur border border-white/20 flex items-center justify-center text-white font-extrabold shadow-inner">
              <Store className="w-6 h-6 text-yellow-300" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-2 text-white">
                {clientData?.clientName || 'Apna Digital Hub - Certificate Management'}
              </h1>
              <p className="text-xs text-blue-100 font-medium flex items-center gap-2">
                <span>Owner: {clientData?.ownerName || 'CSC Partner'}</span>
                <span>•</span>
                <span>Phone: {clientData?.phone || 'N/A'}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* 2-LINE LICENSE PLAN & DAYS STATUS BADGE */}
            <div 
              onClick={() => setActiveTab('profile')}
              title="Click to view subscription / upgrade plan"
              className={`flex flex-col items-center justify-center px-3.5 py-1.5 rounded-xl border text-center shadow-xs cursor-pointer transition select-none ${
                isLicenseExpired
                  ? 'bg-rose-500/25 border-rose-400/50 text-rose-100 hover:bg-rose-500/35 animate-pulse'
                  : isTrialPlan
                    ? 'bg-amber-400/25 border-amber-300/50 text-amber-100 hover:bg-amber-400/35'
                    : 'bg-emerald-400/20 border-emerald-300/40 text-emerald-100 hover:bg-emerald-400/30'
              }`}
            >
              {/* Line 1: Plan Name */}
              <div className="text-[11px] font-black tracking-wide uppercase flex items-center gap-1">
                {isLicenseExpired ? (
                  <span className="text-rose-200">⚠️ PLAN EXPIRED</span>
                ) : isTrialPlan ? (
                  <span className="text-amber-300">⚡ FREE TRIAL</span>
                ) : (
                  <span className="text-emerald-300">
                    {clientData?.planType === 'MONTHLY' ? 'MONTHLY PLAN'
                      : clientData?.planType === 'HALF_YEARLY' ? 'HALF-YEARLY PLAN'
                      : clientData?.planType === 'YEARLY' ? 'YEARLY PLAN'
                      : clientData?.planType === 'LIFETIME' ? 'LIFETIME PLAN'
                      : (clientData?.planType || 'ACTIVE PLAN')}
                  </span>
                )}
              </div>
              
              {/* Line 2: Small Text - Days Left / Entries */}
              <div className="text-[9.5px] font-bold font-mono opacity-90 leading-tight">
                {isLicenseExpired ? (
                  <span className="text-rose-300">0 Days Left</span>
                ) : isTrialPlan ? (
                  <span className="text-amber-200">{certificates.length}/5 Entries Used</span>
                ) : isLifetime ? (
                  <span className="text-emerald-200">Unlimited Access</span>
                ) : (
                  <span className="text-emerald-200">{expiryDaysLeft} Days Left</span>
                )}
              </div>
            </div>

            {/* COMPACT ENGINE STATUS PILL */}
            {engineStatus === 'ONLINE' ? (
              <>
              <button
                type="button"
                onClick={checkLocalEngine}
                title="Sync Engine Connected (Port 5000) - Click to verify"
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 text-xs font-black shadow-xs cursor-pointer transition select-none"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400"></span>
                </span>
                <span className="hidden sm:inline">Engine Active</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  showToast('info', 'Restarting Engine...', 'Local Engine restart ho raha hai, 3 second wait karein...');
                  try {
                    await axios.post('http://localhost:5000/api/settings/restart-engine');
                  } catch (e) {}
                  setTimeout(() => {
                    checkLocalEngine();
                    showToast('success', 'Engine Restarted', 'Local Engine restart complete!');
                  }, 3500);
                }}
                title="Restart Local Engine"
                className="flex items-center justify-center p-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/35 text-amber-200 border border-amber-300/40 text-xs font-black shadow-xs cursor-pointer transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowEngineModal(true)}
                title="Sync Engine Offline - Click to Download & Setup"
                className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/40 text-xs font-black shadow-xs cursor-pointer transition select-none animate-pulse"
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                </span>
                <span className="hidden sm:inline">Engine Offline</span>
                <Download className="w-3.5 h-3.5 text-rose-300" />
              </button>
            )}

            <button
              onClick={() => handleOpenAddModal('JHIC')}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm shadow-md transition"
            >
              <Plus className="w-4 h-4" />
              New Certificate Entry
            </button>
            <button
              onClick={onLogout}
              title="Logout"
              className="p-2.5 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 border border-rose-300 transition flex items-center justify-center font-bold shadow-sm"
            >
              <Power className="w-5 h-5 text-rose-600" />
            </button>
          </div>
        </div>
      </header>

      {/* URGENT LICENSE EXPIRED ALERT BANNER */}
      {isLicenseExpired && (
        <div className="bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white px-6 py-3.5 shadow-lg border-b border-rose-800 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0 text-xl">
              ⚠️
            </div>
            <div>
              <div className="font-black text-sm uppercase tracking-wide flex items-center gap-2">
                <span>आपकी सॉफ्टवेयर सदस्यता समाप्त (Expired) हो चुकी है!</span>
              </div>
              <p className="text-xs text-rose-100 font-medium mt-0.5">
                नयी एंट्री (New Entry), एडिट/डिलीट एवं व्हाट्सएप अलर्ट्स बंद हैं। पुराने रिकॉर्ड्स का झारसेवा स्टेटस सिंक (Sync) चालू रहेगा।
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('profile');
              }}
              className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 fill-slate-950" />
              <span>Renew / Upgrade Plan</span>
            </button>
          </div>
        </div>
      )}

      {/* LEFT SIDE MENU DRAWER (AUTO HIDE BY DEFAULT) */}
      {isSideMenuOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop Overlay */}
          <div 
            onClick={() => setIsSideMenuOpen(false)}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in"
          ></div>

          <aside className="absolute inset-y-0 left-0 max-w-full flex pr-10">
            <div className="w-72 bg-slate-900 text-white shadow-2xl border-r border-slate-800 flex flex-col justify-between p-6 space-y-6 animate-in slide-in-from-left duration-300">
              <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-extrabold">
                      <Store className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-white tracking-tight">Client Navigation</h3>
                      <p className="text-[11px] text-slate-400">Shop Control Menu</p>
                    </div>
                  </div>

                  <button 
                    onClick={() => setIsSideMenuOpen(false)}
                    className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Navigation Items */}
                <nav className="space-y-2">
                  <button
                    onClick={() => { setActiveTab('dashboard'); setIsSideMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition ${
                      activeTab === 'dashboard'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <LayoutDashboard className="w-4 h-4 text-blue-400" />
                      <span>1. Dashboard</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 text-[10px] font-extrabold">Main</span>
                  </button>

                  <button
                    onClick={() => { setActiveTab('code_master'); setIsSideMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition ${
                      activeTab === 'code_master'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Code className="w-4 h-4 text-emerald-400" />
                      <span>2. Code Master</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold">
                      {CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).length} Codes
                    </span>
                  </button>

                  <button
                    onClick={() => { setIsProfileModalOpen(true); setIsSideMenuOpen(false); }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl font-bold text-xs transition ${
                      activeTab === 'profile'
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <User className="w-4 h-4 text-amber-400" />
                      <span>3. Profile Settings</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-extrabold">Account</span>
                  </button>
                </nav>
              </div>

              {/* Bottom Footer Details */}
              <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-2 text-xs">
                <div className="text-[11px] font-bold text-slate-400">Registered HWID:</div>
                <div className="font-mono text-[10px] text-amber-300 font-extrabold break-all bg-slate-900 p-2 rounded-xl border border-slate-800 select-all">
                  {clientData?.hwid || localStorage.getItem('CLIENT_SYSTEM_HWID') || 'HWID Locked'}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Main Dashboard Content - FULL PAGE WIDTH */}
      <main className="w-full px-6 md:px-10 py-8 flex-1 space-y-8">
        {/* KPI Metric Summary Cards - FULL PAGE WIDTH */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5 w-full">
          <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-blue-700 mb-1">Total Records</p>
              <h3 className="text-2xl font-extrabold text-blue-900">{totalRecords}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-sky-50/70 border border-sky-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-sky-700 mb-1">Under Process</p>
              <h3 className="text-2xl font-extrabold text-sky-900">{underProcessCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-emerald-700 mb-1">Delivered</p>
              <h3 className="text-2xl font-extrabold text-emerald-900">{deliveredCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-amber-700 mb-1">Rejected</p>
              <h3 className="text-2xl font-extrabold text-amber-900">{rejectedCount}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <XCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-indigo-700 mb-1">Total Fees</p>
              <h3 className="text-2xl font-extrabold text-indigo-900">₹{totalFees}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              ₹
            </div>
          </div>

          <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-rose-700 mb-1">Total Dues</p>
              <h3 className="text-2xl font-extrabold text-rose-900">₹{totalDues}</h3>
            </div>
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center font-bold">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Client Quick Action Shortcuts Bar */}
        <div className="bg-white/90 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-xs hover:shadow ${
                activeTab === 'dashboard' 
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm' 
                  : 'bg-blue-50/80 hover:bg-blue-100 text-blue-900 border-blue-200'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('code_master')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-xs hover:shadow ${
                activeTab === 'code_master' 
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' 
                  : 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
              }`}
            >
              <Code className="w-4 h-4" />
              <span>Code Master</span>
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-xs hover:shadow ${
                activeTab === 'profile' 
                  ? 'bg-amber-600 text-white border-amber-600 shadow-sm' 
                  : 'bg-amber-50/80 hover:bg-amber-100 text-amber-900 border-amber-200'
              }`}
            >
              <User className="w-4 h-4" />
              <span>Profile Settings</span>
            </button>

            <button
              onClick={() => setActiveTab('message_master')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-xs hover:shadow ${
                activeTab === 'message_master' 
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' 
                  : 'bg-emerald-50/80 hover:bg-emerald-100 text-emerald-900 border-emerald-200'
              }`}
            >
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>Message Master</span>
            </button>
          </div>
        </div>

        {activeTab === 'code_master' ? (
          <CodeMasterView showToast={showToast} />
        ) : activeTab === 'profile' ? (
          <ProfileSettingsView clientData={clientData} showToast={showToast} />
        ) : activeTab === 'message_master' ? (
          <MessageMasterView showToast={showToast} onBackToDashboard={() => setActiveTab('dashboard')} />
        ) : (
          <>
            {/* Sub-Services Quick Launch Cards - FULL PAGE WIDTH IN 1 ROW */}
            <section className="space-y-2.5 w-full">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600" />
            Direct Service Quick Launch Cards
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-2.5 w-full">
            {CERTIFICATE_CATEGORIES.map((cat) => {
              const styles = CATEGORY_COLOR_STYLES[cat.id] || {
                cardBg: 'bg-slate-50/90 border-slate-200',
                titleText: 'text-slate-900',
                borderDivider: 'border-slate-200/80',
                btnBg: 'bg-blue-600 hover:bg-blue-700 text-white'
              };

              return (
                <div key={cat.id} className={`${styles.cardBg} border rounded-2xl p-2.5 shadow-xs flex flex-col justify-between h-full`}>
                  <div className={`border-b ${styles.borderDivider} pb-1 mb-1.5 flex items-center justify-center gap-1 text-center`}>
                    <span className={`text-[11px] font-black uppercase tracking-tight text-center truncate ${styles.titleText}`}>{cat.name}</span>
                    {cat.id === 'pancard' && (
                      <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-amber-200/80 text-amber-950 text-[9px] font-black" title="Coming Soon">
                        <Lock className="w-2.5 h-2.5" />
                        <span>SOON</span>
                      </span>
                    )}
                  </div>
                  <div className="flex-1 flex flex-col justify-center w-full">
                    <div className={`grid gap-1 ${cat.subServices.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      {cat.subServices.map((sub) => {
                        const isPanLocked = cat.id === 'pancard' || sub.code.startsWith('PAN');
                        return (
                          <button
                            key={sub.code}
                            onClick={() => {
                              if (isPanLocked) {
                                showToast('info', 'Service Coming Soon', 'PAN Card status service will be coming soon!');
                                return;
                              }
                              handleOpenAddModal(sub.code);
                            }}
                            className={`flex items-center justify-center gap-1 px-2 py-1.5 rounded-xl ${
                              isPanLocked 
                                ? 'bg-amber-600/75 hover:bg-amber-600 text-white cursor-pointer opacity-95' 
                                : styles.btnBg
                            } text-[11px] font-extrabold transition shadow-xs hover:shadow text-center relative group`}
                          >
                            <span className="truncate">{sub.code}</span>
                            {isPanLocked && <Lock className="w-3 h-3 text-amber-100 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Category Quick Filter Bar with Certificate Counts */}
        <div className="bg-white/90 backdrop-blur-md p-3 rounded-2xl border border-slate-200/80 shadow-xs w-full">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 w-full">
            {/* ALL Category */}
            <button
              onClick={() => setCategoryFilter('ALL')}
              className={`w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-extrabold transition border ${
                categoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
            >
              <span>ALL</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                categoryFilter === 'ALL' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-800'
              }`}>
                {certificates.length}
              </span>
            </button>

            {/* Category Buttons with Custom Vibrant Themes */}
            {[
              { id: 'income', label: 'JHIC', activeBg: 'bg-emerald-600 text-white border-emerald-600', inactiveBg: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border-emerald-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-emerald-200/80 text-emerald-900' },
              { id: 'caste', label: 'CST', activeBg: 'bg-purple-600 text-white border-purple-600', inactiveBg: 'bg-purple-50 hover:bg-purple-100 text-purple-900 border-purple-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-purple-200/80 text-purple-900' },
              { id: 'residential', label: 'RES', activeBg: 'bg-blue-600 text-white border-blue-600', inactiveBg: 'bg-blue-50 hover:bg-blue-100 text-blue-900 border-blue-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-blue-200/80 text-blue-900' },
              { id: 'obc', label: 'OBC', activeBg: 'bg-fuchsia-600 text-white border-fuchsia-600', inactiveBg: 'bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-900 border-fuchsia-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-fuchsia-200/80 text-fuchsia-900' },
              { id: 'ews', label: 'EWS', activeBg: 'bg-teal-600 text-white border-teal-600', inactiveBg: 'bg-teal-50 hover:bg-teal-100 text-teal-900 border-teal-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-teal-200/80 text-teal-900' },
              { id: 'marriage', label: 'MRG', activeBg: 'bg-rose-600 text-white border-rose-600', inactiveBg: 'bg-rose-50 hover:bg-rose-100 text-rose-900 border-rose-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-rose-200/80 text-rose-900' },
              { id: 'pancard', label: 'PAN CARD', activeBg: 'bg-amber-600 text-white border-amber-600', inactiveBg: 'bg-amber-50 hover:bg-amber-100 text-amber-900 border-amber-200', badgeActive: 'bg-white/20 text-white', badgeInactive: 'bg-amber-200/80 text-amber-900' }
            ].map((catItem) => {
              const count = getCategoryRecordCount(catItem.id);
              const isActive = categoryFilter === catItem.id;
              
              return (
                <button
                  key={catItem.id}
                  onClick={() => setCategoryFilter(isActive ? 'ALL' : catItem.id)}
                  className={`w-full flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-extrabold transition border ${
                    isActive ? catItem.activeBg : catItem.inactiveBg
                  }`}
                >
                  <span>{catItem.label}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                    isActive ? catItem.badgeActive : catItem.badgeInactive
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Certificate Table Section - FULL PAGE WIDTH */}
        <section className="space-y-4 w-full">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm w-full">
            {/* Search Box - EXPANSD TO FILL ALL REMAINING BLANK AREA */}
            <div className="relative flex-1 min-w-[240px] w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Ref No, Name, Phone..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-medium shadow-2xs"
              />
            </div>

            {/* Toolbar Action Controls in requested order: 1. Status Dropdown, 2. Sync List, 3. Sync All, 4. Download */}
            <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto justify-end">
              {/* 1. Status Dropdown */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-extrabold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="ALL">All Status ({certificates.length})</option>
                <option value="INITIATED">Initiated (Submitted)</option>
                <option value="CI_UNDER_PROCESS">CI Under Process</option>
                <option value="CO_UNDER_PROCESS">CO Under Process</option>
                <option value="SDO_UNDER_PROCESS">SDO / DC Under Process</option>
                <option value="DELIVERED">Delivered (Issued)</option>
                <option value="REJECTED">Rejected</option>
                <option value="WAITING">All Waiting (Objections)</option>
                <option value="RK_WAITING">RK Waiting (Karmachari)</option>
                <option value="CI_WAITING">CI Waiting (Inspector)</option>
                <option value="CO_WAITING">CO Waiting (Circle Officer)</option>
                <option value="SDO_WAITING">SDO Waiting (SDO / DC)</option>
              </select>

              {/* 2. Sync List Button (Live Jharsewa Sync for Current Filtered List) */}
              <button 
                onClick={handleSyncFilteredList}
                disabled={isSyncingAll}
                title="Sync live status for currently filtered certificates list"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 text-xs font-extrabold transition shadow-xs disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 text-cyan-600 ${isSyncingAll ? 'animate-spin' : ''}`} />
                <span>Sync List</span>
              </button>

              {/* 3. Sync All Button */}
              <button
                onClick={handleSyncAll}
                disabled={isSyncingAll}
                title="Sync All Active Certificates"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition shadow-xs disabled:opacity-50"
              >
                <Zap className={`w-4 h-4 ${isSyncingAll ? 'animate-spin' : ''}`} />
                <span>{isSyncingAll ? 'Syncing All...' : 'Sync All'}</span>
              </button>

              {/* 3.5 Stop Sync Button (Resets running syncs) */}
              <button
                onClick={handleStopAllSync}
                title="Stop all running sync processes & reset"
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold transition shadow-xs"
              >
                <StopCircle className="w-4 h-4 text-rose-600" />
                <span>Stop Sync</span>
              </button>

              {/* 1.5 Handed Over (Delivered Archive Page) Toggle */}
              <button
                onClick={() => {
                  setShowRejectedPage(false);
                  setShowHandedOverPage(prev => !prev);
                }}
                title={showHandedOverPage ? 'Wapas Main Dashboard par jayein' : 'Sabhi purane Delivered / Handed Over certificates dekhein'}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition shadow-xs border ${
                  showHandedOverPage
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                }`}
              >
                <CheckCircle2 className={`w-4 h-4 ${showHandedOverPage ? 'text-white' : 'text-emerald-600'}`} />
                <span>{showHandedOverPage ? '← Back to Dashboard' : `Delivered Archive (${handedOverCount})`}</span>
              </button>

              {/* 1.6 Rejected Certificates List Toggle */}
              <button
                onClick={() => {
                  setShowHandedOverPage(false);
                  setShowRejectedPage(prev => !prev);
                }}
                title={showRejectedPage ? 'Wapas Main Dashboard par jayein' : 'Sabhi Rejected certificates ki alag list dekhein'}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition shadow-xs border ${
                  showRejectedPage
                    ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700'
                    : 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200'
                }`}
              >
                <XCircle className={`w-4 h-4 ${showRejectedPage ? 'text-white' : 'text-rose-600'}`} />
                <span>{showRejectedPage ? '← Back to Dashboard' : `Rejected (${rejectedListCount})`}</span>
              </button>

              {/* 3.6 Start / Stop Auto-Download Button */}
              <button
                type="button"
                onClick={handleToggleAutoDownload}
                title={isAutoDlEnabled || autoDlStatus.activeRefNo ? 'Stop background download & logout Jharsewa session' : 'Start background auto-download for DELIVERED certificates'}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold transition shadow-xs ${
                  isAutoDlEnabled || autoDlStatus.activeRefNo || autoDlStatus.queuedRefNos.length > 0
                    ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                }`}
              >
                {isAutoDlEnabled || autoDlStatus.activeRefNo || autoDlStatus.queuedRefNos.length > 0 ? (
                  <>
                    <StopCircle className="w-4 h-4" />
                    <span>Stop Download</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>Start Auto-DL</span>
                  </>
                )}
              </button>

              {/* 4. Download Data Button */}
              <button
                onClick={handleExportCSV}
                title="Download / Export Data (CSV)"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition shadow-xs"
              >
                <Download className="w-4 h-4 text-emerald-600" />
                <span>Download</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm w-full">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-center border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="px-6 py-4 text-center">Ref Number</th>
                    <th className="px-6 py-4 text-center">Applicant & Phone</th>
                    <th className="px-6 py-4 text-center">Cert Type</th>
                    <th className="px-6 py-4 text-center">Entry Date</th>
                    <th className="px-6 py-4 text-center">Status</th>
                    <th className="px-6 py-4 text-center">Fees / Dues</th>
                    <th className="px-6 py-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-slate-400">
                        Loading Certificates from Cloud...
                      </td>
                    </tr>
                  ) : filteredCertificates.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-12 text-center text-slate-400">
                        No certificate entries found. Click "+ New Certificate Entry" to add one!
                      </td>
                    </tr>
                  ) : (
                    filteredCertificates.map((cert) => (
                      <tr key={cert.id} className="hover:bg-blue-50/20 transition">
                        <td className="px-6 py-4 font-mono font-bold text-blue-700 text-center">
                          {cert.refNo}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="font-bold text-slate-900">{cert.applicantName}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{cert.mobile}</div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-black inline-block">
                            {cert.certType}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-slate-600 font-mono font-semibold text-center">
                          {formatDateDDMMYYYY(cert.entryDate)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5 flex-wrap">
                            <span className={`px-3 py-1 rounded-full text-[10px] uppercase font-black inline-block tracking-tight ${getStatusBadgeStyle(cert.currentStatus)}`}>
                              {cert.currentStatus || 'INITIATED'}
                            </span>
                            {newlyUpdatedCertIds.has(String(cert.id)) && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-xs animate-bounce" title="Status newly updated in last Sync All!">
                                ✨ NEW
                              </span>
                            )}
                          </div>
                          {(cert.syncStatus === 'QUEUED' || cert.syncStatus === 'PROCESSING' || syncingId === cert.id) && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] uppercase font-black tracking-tight bg-amber-100 text-amber-900 border border-amber-300 animate-pulse block mt-1 shadow-2xs">
                              ⏳ Checking Live...
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="font-bold text-slate-900">Paid: ₹{cert.paidAmount} / ₹{cert.totalFee}</div>
                          {cert.duesAmount > 0 ? (
                            <div className="text-[10px] text-rose-600 font-bold">Dues: ₹{cert.duesAmount}</div>
                          ) : (
                            <div className="text-[10px] text-emerald-600 font-bold">Fully Paid</div>
                          )}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {cert.currentStatus && String(cert.currentStatus).toUpperCase().includes('DELIVERED') ? (
                              <>
                                {/* Delivered: Modern iOS Toggle Switch (Given) */}
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={Boolean(cert.handedOver)}
                                  onClick={() => handleToggleHandedOver(cert)}
                                  title={cert.handedOver ? 'Uncheck to restore to Main Dashboard' : 'Customer ko printout de diya? Toggle ON karein'}
                                  className={`inline-flex items-center gap-2 pl-2.5 pr-1.5 py-1 rounded-full border cursor-pointer select-none transition-all duration-200 shadow-xs ${
                                    cert.handedOver
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                      : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-500'
                                  }`}
                                >
                                  <span className="text-[10px] font-extrabold tracking-tight">
                                    {cert.handedOver ? 'Given' : 'Give'}
                                  </span>
                                  <span
                                    className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200 ${
                                      cert.handedOver ? 'bg-emerald-500' : 'bg-slate-300'
                                    }`}
                                  >
                                    <span
                                      className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                                        cert.handedOver ? 'translate-x-3.5' : 'translate-x-0.5'
                                      }`}
                                    />
                                  </span>
                                </button>

                                {/* Delivered: Download Button (shows Spinner when background-downloading, Tick once downloaded) */}
                                {(() => {
                                  const refUpper = String(cert.refNo || '').toUpperCase().trim();
                                  const isBgDownloading = autoDlStatus.activeRefNo === refUpper;
                                  const isBgQueued = autoDlStatus.queuedRefNos.includes(refUpper);
                                  const isDone = isCertDownloaded(cert);
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => handleDownloadCertPdf(cert, false)}
                                      title={
                                        isBgDownloading
                                          ? 'Background mein PDF download ho raha hai...'
                                          : isBgQueued
                                          ? 'Background download queue mein hai...'
                                          : isDone
                                          ? `Already Downloaded (${cert.pdfFileName || cert.refNo}) — Click to re-download`
                                          : 'Download English Certificate PDF'
                                      }
                                      className={`p-2 rounded-xl border transition shadow-xs ${
                                        isBgDownloading
                                          ? 'bg-sky-100 text-sky-700 border-sky-300 animate-pulse'
                                          : isBgQueued
                                          ? 'bg-amber-50 text-amber-700 border-amber-200'
                                          : isDone
                                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-700'
                                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                      }`}
                                    >
                                      {isBgDownloading ? (
                                        <RefreshCw className="w-4 h-4 animate-spin text-sky-600" />
                                      ) : isDone ? (
                                        <CheckCircle2 className="w-4 h-4 text-white" />
                                      ) : (
                                        <Download className="w-4 h-4" />
                                      )}
                                    </button>
                                  );
                                })()}
                              </>
                            ) : (
                              <>
                                {/* 1. Sync Status Bot */}
                                <button
                                  onClick={() => handleSyncSingle(cert)}
                                  disabled={syncingId === cert.id || cert.syncStatus === 'QUEUED' || cert.syncStatus === 'PROCESSING'}
                                  title="Sync Jharsewa Status"
                                  className="p-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition shadow-xs disabled:opacity-50"
                                >
                                  <RefreshCw className={`w-4 h-4 ${(syncingId === cert.id || cert.syncStatus === 'QUEUED' || cert.syncStatus === 'PROCESSING') ? 'animate-spin text-blue-600' : ''}`} />
                                </button>

                                {/* 2. View Entry */}
                                <button
                                  onClick={() => handleOpenViewModal(cert)}
                                  title="View Details"
                                  className="p-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition shadow-xs"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              </>
                            )}

                            {/* 2.5 Print (For Delivered: opens cached PDF via blob URL to bypass IDM; otherwise Print Receipt) */}
                            <button
                              onClick={async () => {
                                if (cert.currentStatus && String(cert.currentStatus).toUpperCase().includes('DELIVERED')) {
                                  if (isCertDownloaded(cert)) {
                                    try {
                                      const url = `http://localhost:5000/api/certificates/view-pdf?asJson=true&refNo=${encodeURIComponent(cert.refNo || '')}&applicantName=${encodeURIComponent(cert.applicantName || '')}`;
                                      const res = await axios.get(url);
                                      if (!res?.data?.success || !res?.data?.base64Pdf) throw new Error('PDF not found');
                                      const bin = atob(res.data.base64Pdf);
                                      const bytes = new Uint8Array(bin.length);
                                      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
                                      const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
                                      window.open(blobUrl, '_blank');
                                    } catch (e) {
                                      handleDownloadCertPdf(cert, true);
                                    }
                                  } else {
                                    handleDownloadCertPdf(cert, true);
                                  }
                                } else {
                                  setReceiptModalCert(cert);
                                }
                              }}
                              title={cert.currentStatus && String(cert.currentStatus).toUpperCase().includes('DELIVERED') ? 'Open PDF & Print Certificate' : 'Print Receipt & Send WhatsApp'}
                              className="p-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition shadow-xs"
                            >
                              <Printer className="w-4 h-4 text-purple-600" />
                            </button>

                            {/* 3. Edit Entry */}
                            <button
                              onClick={() => handleOpenEditModal(cert)}
                              title="Edit Entry"
                              className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition shadow-xs"
                            >
                              <Edit className="w-4 h-4" />
                            </button>

                            {/* 3.5 Send Downloaded PDF directly on WhatsApp (Delivered certificates) */}
                            {cert.currentStatus && String(cert.currentStatus).toUpperCase().includes('DELIVERED') && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!cert.mobile) {
                                    showToast('error', 'Mobile Missing', 'Is certificate mein mobile number nahi hai.');
                                    return;
                                  }
                                  showToast('info', 'Sending PDF...', `${cert.applicantName} (+91 ${cert.mobile}) ko WhatsApp par PDF bhej rahe hain...`);
                                  try {
                                    const res = await axios.post('http://localhost:5000/api/certificates/send-downloaded-pdf', {
                                      refNo: cert.refNo,
                                      applicantName: cert.applicantName,
                                      certType: getCertFullDisplayName(cert.certType),
                                      mobile: cert.mobile
                                    });
                                    if (res?.data?.success) {
                                      showToast('success', 'WhatsApp Sent 🎉', `PDF +91 ${cert.mobile} ke WhatsApp par bhej diya gaya!`);
                                    } else {
                                      throw new Error(res?.data?.error || 'Send failed');
                                    }
                                  } catch (err) {
                                    showToast('error', 'Send Failed', err?.response?.data?.error || err.message || 'WhatsApp PDF send nahi ho saka.');
                                  }
                                }}
                                title={`Send downloaded PDF to +91 ${cert.mobile || ''} on WhatsApp`}
                                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition shadow-xs"
                              >
                                <Send className="w-4 h-4 text-emerald-600" />
                              </button>
                            )}

                            {/* 4. Delete Entry (hidden for Delivered certificates) */}
                            {!(cert.currentStatus && String(cert.currentStatus).toUpperCase().includes('DELIVERED')) && (
                              <button
                                onClick={() => handleDeleteCertificate(cert.id, cert.refNo)}
                                title="Delete Entry"
                                className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition shadow-xs"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </>
    )}
  </main>

      {/* Entry Modal - ENHANCED BATCH & MULTI-ITEM LIST MODAL (MAX-W-4XL) */}
      {isEntryModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-4xl w-full shadow-2xl space-y-6 my-8 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-extrabold shadow-xs">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">New Certificate Entry</h3>
                  <p className="text-xs text-slate-500 font-medium">Add applicant & certificate entries to list before saving</p>
                </div>
              </div>
              <button 
                onClick={() => setIsEntryModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCertificate} className="space-y-6 text-xs font-medium">
              
              {/* 1. Applicant Details */}
              <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-extrabold text-blue-800 uppercase tracking-wider flex items-center gap-2">
                  <User className="w-4 h-4 text-blue-600" />
                  Applicant Details
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Applicant Name *</label>
                    <input
                      type="text"
                      required
                      value={applicantInfo.applicantName}
                      onChange={(e) => setApplicantInfo(prev => ({ ...prev, applicantName: e.target.value }))}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">WhatsApp Mobile No *</label>
                    <input
                      type="text"
                      required
                      value={applicantInfo.mobile}
                      onChange={(e) => setApplicantInfo(prev => ({ ...prev, mobile: e.target.value }))}
                      placeholder="e.g. 9876543210"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono font-semibold focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Village / Address</label>
                    <input
                      type="text"
                      value={applicantInfo.address}
                      onChange={(e) => setApplicantInfo(prev => ({ ...prev, address: e.target.value }))}
                      placeholder="e.g. Village Address"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* 2. Certificate Details Entry & Add to List */}
              <div className="bg-blue-50/50 border border-blue-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-blue-900 uppercase tracking-wider flex items-center gap-2">
                    <Tag className="w-4 h-4 text-blue-600" />
                    Certificate Details
                  </h4>
                  <span className="text-[11px] text-blue-600 font-bold">Add item to list</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Certificate Sub-Type</label>
                    <select
                      value={itemForm.certType}
                      onChange={(e) => handleItemCertTypeChange(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold"
                    >
                      {CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).map(s => (
                        <option key={s.code} value={s.code}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Reference Number *</label>
                    <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20">
                      <span className="px-3 py-2 bg-slate-100 text-blue-800 font-mono font-black border-r border-slate-300 text-xs select-none whitespace-nowrap">
                        {(() => {
                          const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices || []).find(s => s.code === itemForm.certType);
                          return getDynamicRefPrefix(subObj ? subObj.prefix : `${itemForm.certType || 'JHIC'}/${new Date().getFullYear()}/`, itemForm.entryDate);
                        })()}
                      </span>
                      <input
                        type="text"
                        value={(() => {
                          const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices || []).find(s => s.code === itemForm.certType);
                          const prefix = getDynamicRefPrefix(subObj ? subObj.prefix : `${itemForm.certType || 'JHIC'}/${new Date().getFullYear()}/`, itemForm.entryDate);
                          const currentVal = itemForm.refNo || '';
                          return currentVal.startsWith(prefix) ? currentVal.slice(prefix.length) : currentVal;
                        })()}
                        onChange={(e) => {
                          const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices || []).find(s => s.code === itemForm.certType);
                          const prefix = getDynamicRefPrefix(subObj ? subObj.prefix : `${itemForm.certType || 'JHIC'}/${new Date().getFullYear()}/`, itemForm.entryDate);
                          const serialOnly = (e.target.value || '').replace(/[^a-zA-Z0-9]/g, '');
                          setItemForm(prev => ({ ...prev, refNo: prefix + serialOnly }));
                        }}
                        placeholder="123456"
                        className="w-full bg-transparent px-3 py-2 text-slate-900 font-mono font-bold focus:outline-none text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-slate-700 font-bold mb-1">Application Date</label>
                    <input
                      type="date"
                      value={itemForm.entryDate}
                      onChange={(e) => setItemForm(prev => ({ ...prev, entryDate: e.target.value }))}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                    />
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleAddToList}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold shadow-sm transition"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Add to List
                    </button>
                  </div>
                </div>
              </div>

              {/* 3. Certificate Added List Table */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs space-y-2 p-3">
                <div className="flex items-center justify-between px-2 pb-1 border-b border-slate-100">
                  <h4 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-blue-600" />
                    Certificate Added List ({draftList.length > 0 ? draftList.length : (itemForm.refNo ? 1 : 0)})
                  </h4>
                  <span className="text-[11px] text-slate-400 font-medium">Items ready to be saved</span>
                </div>

                <div className="border border-slate-100 rounded-xl overflow-x-auto max-h-48">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Sub-Type</th>
                        <th className="px-3 py-2">Reference Number</th>
                        <th className="px-3 py-2">Date</th>
                        <th className="px-3 py-2">Fee (₹)</th>
                        <th className="px-3 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-semibold text-slate-800">
                      {draftList.length === 0 ? (
                        itemForm.refNo ? (
                          <tr className="bg-blue-50/30">
                            <td className="px-3 py-2 text-slate-400">1</td>
                            <td className="px-3 py-2 font-bold text-blue-700">{itemForm.certType}</td>
                            <td className="px-3 py-2 font-mono font-bold text-slate-900">{itemForm.refNo}</td>
                            <td className="px-3 py-2 text-slate-600">{formatDateDDMMYYYY(itemForm.entryDate)}</td>
                            <td className="px-3 py-2 font-bold text-slate-900">₹{itemForm.totalFee}</td>
                            <td className="px-3 py-2 text-right text-slate-400 italic">Form Entry</td>
                          </tr>
                        ) : (
                          <tr>
                            <td colSpan="6" className="px-4 py-4 text-center text-slate-400 font-medium italic">
                              No certificates added yet. Fill details above and click "+ Add to List".
                            </td>
                          </tr>
                        )
                      ) : (
                        draftList.map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="px-3 py-2 text-slate-500 font-bold">{idx + 1}</td>
                            <td className="px-3 py-2 font-bold text-blue-700">{item.certType}</td>
                            <td className="px-3 py-2 font-mono font-bold text-slate-900">{item.refNo}</td>
                            <td className="px-3 py-2 text-slate-600">{formatDateDDMMYYYY(item.entryDate)}</td>
                            <td className="px-3 py-2 font-bold text-slate-900">₹{item.totalFee}</td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => handleRemoveFromList(item.id)}
                                className="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition"
                                title="Remove item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Payment & Totals Summary */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                <div>
                  <label className="block text-slate-600 font-bold mb-1">Total Fee Count / Sum (₹)</label>
                  <div className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-extrabold text-sm flex items-center justify-between">
                    <span>₹{draftList.length > 0 ? draftList.reduce((sum, item) => sum + item.totalFee, 0) : (parseFloat(itemForm.totalFee) || 0)}</span>
                    <span className="text-[10px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full font-bold">
                      {draftList.length > 0 ? draftList.length : 1} Item(s)
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Paid Amount (₹) *</label>
                  <input
                    type="number"
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-emerald-800 font-extrabold text-sm focus:ring-2 focus:ring-emerald-500/20"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-bold mb-1">Calculated Dues (₹)</label>
                  {(() => {
                    const totalSum = draftList.length > 0 ? draftList.reduce((sum, item) => sum + item.totalFee, 0) : (parseFloat(itemForm.totalFee) || 0);
                    const dues = Math.max(0, totalSum - (parseFloat(paidAmountInput) || 0));
                    return (
                      <div className={`w-full bg-white border border-slate-300 rounded-xl px-3 py-2 font-extrabold text-sm ${dues > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        ₹{dues}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* 5. Footer Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={handleResetForm}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className="w-4 h-4 text-slate-500" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEntryModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                  >
                    Close
                  </button>
                </div>

                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 text-sm"
                >
                  <FileText className="w-4 h-4" />
                  Save Certificate Record(s)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VIEW CERTIFICATE MODAL */}
      {viewingCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-xl w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 font-extrabold">
                  <Eye className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900">Certificate Details</h3>
                  <p className="text-xs text-blue-600 font-mono font-bold">{viewingCert.refNo}</p>
                </div>
              </div>
              <button 
                onClick={() => setViewingCert(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <p className="text-slate-400 font-bold mb-0.5">Applicant Name</p>
                  <p className="text-sm font-bold text-slate-900">{viewingCert.applicantName}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-bold mb-0.5">WhatsApp Mobile</p>
                  <p className="text-sm font-mono font-bold text-slate-900 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-emerald-600" />
                    {viewingCert.mobile}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-bold mb-0.5">Village / Address</p>
                  <p className="text-slate-800">{viewingCert.address || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-slate-400 font-bold mb-0.5">Application Date</p>
                  <p className="text-slate-800 font-mono font-bold">{formatDateDDMMYYYY(viewingCert.entryDate)}</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                <div>
                  <p className="text-slate-500 font-bold mb-0.5">Cert Sub-Type</p>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-black text-[10px]">
                    {viewingCert.certType}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500 font-bold mb-0.5">Status</p>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase font-black inline-block tracking-tight ${getStatusBadgeStyle(viewingCert.currentStatus)}`}>
                    {viewingCert.currentStatus || 'INITIATED'}
                  </span>
                </div>
                <div>
                  <p className="text-slate-500 font-bold mb-0.5">Fees & Dues</p>
                  <p className="text-slate-900 font-bold">Paid: ₹{viewingCert.paidAmount} / ₹{viewingCert.totalFee}</p>
                  {viewingCert.duesAmount > 0 ? (
                    <p className="text-rose-600 font-bold text-[11px]">Dues: ₹{viewingCert.duesAmount}</p>
                  ) : (
                    <p className="text-emerald-600 font-bold text-[11px]">Fully Paid</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                onClick={() => setViewingCert(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const target = viewingCert;
                  setViewingCert(null);
                  handleOpenEditModal(target);
                }}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Edit className="w-4 h-4" />
                Edit Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT CERTIFICATE MODAL */}
      {editingCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Edit className="w-5 h-5 text-amber-600" />
                Edit Certificate Entry
              </h3>
              <button 
                onClick={() => setEditingCert(null)}
                className="text-slate-400 hover:text-slate-700 text-2xl font-bold"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSaveEditCertificate} className="space-y-3 text-xs font-medium">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Certificate Sub-Type</label>
                  <select
                    value={editFormData.certType}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, certType: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold"
                  >
                    {CERTIFICATE_CATEGORIES.flatMap(c => c.subServices).map(s => (
                      <option key={s.code} value={s.code}>{s.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Reference Number *</label>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20">
                    <span className="px-3 py-2 bg-slate-200/80 text-blue-900 font-mono font-black border-r border-slate-300 text-xs select-none whitespace-nowrap">
                      {(() => {
                        const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices || []).find(s => s.code === editFormData.certType);
                        return getDynamicRefPrefix(subObj ? subObj.prefix : `${editFormData.certType || 'JHIC'}/${new Date().getFullYear()}/`, editFormData.entryDate);
                      })()}
                    </span>
                    <input
                      type="text"
                      required
                      value={(() => {
                        const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices || []).find(s => s.code === editFormData.certType);
                        const prefix = getDynamicRefPrefix(subObj ? subObj.prefix : `${editFormData.certType || 'JHIC'}/${new Date().getFullYear()}/`, editFormData.entryDate);
                        const currentVal = editFormData.refNo || '';
                        return currentVal.startsWith(prefix) ? currentVal.slice(prefix.length) : currentVal;
                      })()}
                      onChange={(e) => {
                        const subObj = CERTIFICATE_CATEGORIES.flatMap(c => c.subServices || []).find(s => s.code === editFormData.certType);
                        const prefix = getDynamicRefPrefix(subObj ? subObj.prefix : `${editFormData.certType || 'JHIC'}/${new Date().getFullYear()}/`, editFormData.entryDate);
                        const serialOnly = (e.target.value || '').replace(/[^a-zA-Z0-9]/g, '');
                        setEditFormData(prev => ({ ...prev, refNo: prefix + serialOnly }));
                      }}
                      placeholder="123456"
                      className="w-full bg-transparent px-3 py-2 text-slate-900 font-mono font-bold focus:outline-none text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Applicant Name *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.applicantName}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, applicantName: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">WhatsApp Mobile No *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.mobile}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, mobile: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Application Date</label>
                  <input
                    type="date"
                    value={editFormData.entryDate}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, entryDate: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Village / Address</label>
                  <input
                    type="text"
                    value={editFormData.address}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, address: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900"
                    placeholder="Enter village / address"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">Total Fee (₹)</label>
                  <input
                    type="number"
                    value={editFormData.totalFee}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, totalFee: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Paid Amount (₹)</label>
                  <input
                    type="number"
                    value={editFormData.paidAmount}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, paidAmount: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">Application Status</label>
                  <select
                    value={editFormData.currentStatus}
                    onChange={(e) => setEditFormData(prev => ({ ...prev, currentStatus: e.target.value }))}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-bold text-xs"
                  >
                    <option value="INITIATED">INITIATED (Submitted)</option>
                    <option value="CI_UNDER_PROCESS">CI UNDER PROCESS (Circle Inspector)</option>
                    <option value="CO_UNDER_PROCESS">CO UNDER PROCESS (Circle Officer)</option>
                    <option value="SDO_UNDER_PROCESS">SDO UNDER PROCESS (SDO / DC Level)</option>
                    <option value="DELIVERED">DELIVERED (Issued)</option>
                    <option value="REJECTED">REJECTED</option>
                    <option value="RK_WAITING">RK WAITING (Karmachari Objection)</option>
                    <option value="CI_WAITING">CI WAITING (Inspector Objection)</option>
                    <option value="CO_WAITING">CO WAITING (Circle Officer Objection)</option>
                    <option value="SDO_WAITING">SDO WAITING (SDO Objection)</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCert(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow"
                >
                  Update Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINT RECEIPT & SEND TO WHATSAPP MODAL */}
      {receiptModalCert && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 border border-purple-200 flex items-center justify-center font-black">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">Certificate Acknowledgement Receipt</h3>
                  <p className="text-xs text-purple-600 font-mono font-bold">{receiptModalCert.refNo}</p>
                </div>
              </div>
              <button 
                onClick={() => setReceiptModalCert(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Receipt Card Body */}
            <div id="printable-receipt-card" className="bg-slate-50 border-2 border-dashed border-purple-200 rounded-2xl p-5 space-y-4 text-xs">
              <div className="text-center border-b border-slate-200 pb-3">
                <h4 className="text-sm font-black text-slate-900 uppercase tracking-tight">Pragya Kendra & Cyber Center</h4>
                <p className="text-[11px] text-slate-500 font-bold">Official Application Acknowledgement Slip</p>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                  <span className="text-slate-500 font-bold">Reference Number:</span>
                  <span className="font-mono font-black text-purple-700">{receiptModalCert.refNo}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                  <span className="text-slate-500 font-bold">Applicant Name:</span>
                  <span className="font-extrabold text-slate-900">{receiptModalCert.applicantName}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                  <span className="text-slate-500 font-bold">Mobile Number:</span>
                  <span className="font-mono font-bold text-slate-900">{receiptModalCert.mobile}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                  <span className="text-slate-500 font-bold">Certificate Type:</span>
                  <span className="font-black text-blue-700">{getCertFullDisplayName(receiptModalCert.certType)}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                  <span className="text-slate-500 font-bold">Application Date:</span>
                  <span className="font-mono font-bold text-slate-800">{formatDateDDMMYYYY(receiptModalCert.entryDate)}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200/60 pb-1.5">
                  <span className="text-slate-500 font-bold">Current Status:</span>
                  <span className="font-black text-amber-700 uppercase">{receiptModalCert.currentStatus || 'INITIATED'}</span>
                </div>
                <div className="flex justify-between pt-1">
                  <span className="text-slate-600 font-extrabold">Fee Paid / Dues:</span>
                  <span className="font-extrabold text-emerald-700">₹{receiptModalCert.paidAmount || 0} Paid / ₹{receiptModalCert.duesAmount || 0} Dues</span>
                </div>
              </div>

              <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-slate-200">
                Thank you for using our services! Track live status on our portal.
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const printContent = document.getElementById('printable-receipt-card').outerHTML;
                  const win = window.open('', '', 'width=600,height=700');
                  win.document.write(`<html><head><title>Print Receipt - ${receiptModalCert.refNo}</title><style>body{font-family:sans-serif;padding:20px;}</style></head><body>${printContent}</body></html>`);
                  win.document.close();
                  win.focus();
                  win.print();
                  win.close();
                }}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-2 border border-slate-300 transition"
              >
                <Printer className="w-4 h-4 text-slate-600" />
                <span>Print Receipt</span>
              </button>

              <button
                type="button"
                disabled={isSendingWaReceipt}
                onClick={async () => {
                  if (!receiptModalCert.mobile) {
                    showToast('error', 'Mobile Missing', 'Applicant WhatsApp mobile number is missing.');
                    return;
                  }
                  setIsSendingWaReceipt(true);
                  showToast('info', 'Sending WhatsApp Notification', `Sending status alert to +91 ${receiptModalCert.mobile}...`);
                  
                  try {
                    const success = await sendStatusUpdateWhatsApp(receiptModalCert);
                    if (success) {
                      showToast('success', 'WhatsApp Alert Queued', `Status update queue me lag gaya hai, kuch hi der me +91 ${receiptModalCert.mobile} ko deliver ho jayega!`);
                    } else {
                      showToast('error', 'Send Failed', 'Failed to send WhatsApp status alert.');
                    }
                  } catch (err) {
                    showToast('error', 'Send Error', err.message || 'WhatsApp engine offline.');
                  } finally {
                    setIsSendingWaReceipt(false);
                  }
                }}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className={`w-4 h-4 ${isSendingWaReceipt ? 'animate-bounce' : ''}`} />
                <span>{isSendingWaReceipt ? 'Sending Receipt...' : 'Send to WhatsApp'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LOCAL SYNC ENGINE SETUP & DOWNLOAD MODAL */}
      {showEngineModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black ${
                  engineStatus === 'ONLINE' ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-rose-50 text-rose-600 border border-rose-200'
                }`}>
                  {engineStatus === 'ONLINE' ? <CheckCircle2 className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {engineStatus === 'ONLINE' ? 'Local Sync Engine Active' : 'Local Sync Engine Setup'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {engineStatus === 'ONLINE' ? 'Port 5000 Connected' : 'Auto Jharsewa & WhatsApp Helper'}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setShowEngineModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
              {engineStatus === 'ONLINE' ? (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-800 space-y-1.5">
                  <p className="font-bold text-sm flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Local Engine Active & Connected!
                  </p>
                  <p className="text-[11px] text-emerald-700">Aapka computer background me Jharsewa auto-sync aur WhatsApp alerts ke liye bilkul tayar hai.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-rose-800 space-y-1">
                    <p className="font-bold flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse"></span>
                      Local Engine Offline / Not Running
                    </p>
                    <p className="text-[11px] text-rose-700">
                      Jharsewa captcha verification aur instant WhatsApp status message bhejne ke liye Local Engine zaroori hai.
                    </p>
                  </div>

                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2 text-slate-700 text-xs">
                    <p className="font-black text-slate-900 border-b border-slate-200 pb-1 flex items-center gap-1.5">
                      📌 आसान सेटअप निर्देश (सिर्फ एक बार):
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed">
                      <li>
                        <strong className="text-slate-900">Step 1:</strong> नीचे दिए गए बटन से ZIP फ़ाइल डाउनलोड करें और इसे <code className="bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded font-mono font-bold">C:\</code> ड्राइव में <strong>Extract (Unzip)</strong> करें।
                      </li>
                      <li>
                        <strong className="text-slate-900">Step 2:</strong> फ़ोल्डर के अंदर <code className="bg-indigo-100 text-indigo-900 px-1.5 py-0.5 rounded font-mono font-bold">Start_App.bat</code> पर डबल-क्लिक करें।
                      </li>
                      <li>
                        <strong className="text-slate-900">Step 3:</strong> आपके <strong>Desktop</strong> पर <span className="font-bold text-blue-700">"Certificate Management"</span> नाम का ऐप शॉर्टकट बन जाएगा।
                      </li>
                    </ol>
                    <p className="text-[10px] text-emerald-700 bg-emerald-50/80 p-1.5 rounded-lg border border-emerald-100 font-medium">
                      💡 इसके बाद आपको कभी भी वेबसाइट अलग से खोलने की ज़रूरत नहीं होगी — बस डेस्कटॉप शॉर्टकट खोलें, इंजन और सॉफ़्टवेयर दोनों अपने-आप खुल जाएँगे!
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              {engineStatus === 'ONLINE' && (
                <button
                  type="button"
                  onClick={async () => {
                    showToast('info', 'Restarting Engine...', 'Local Engine restart ho raha hai, 3 second wait karein...');
                    try {
                      await axios.post('http://localhost:5000/api/settings/restart-engine');
                    } catch (e) {}
                    setTimeout(() => {
                      checkLocalEngine();
                      showToast('success', 'Engine Restarted', 'Local Engine restart check complete!');
                    }, 3500);
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-extrabold text-xs transition flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-amber-600" />
                  <span>Restart Engine</span>
                </button>
              )}

              <button
                type="button"
                onClick={checkLocalEngine}
                disabled={isCheckingEngine}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition flex items-center justify-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isCheckingEngine ? 'animate-spin' : ''}`} />
                <span>{isCheckingEngine ? 'Checking...' : 'Check Again'}</span>
              </button>

              {engineStatus !== 'ONLINE' && (
                <a
                  href="https://drive.google.com/uc?export=download&id=1uCwW0U--DJ0il6TmgORoghC2NOsNThn6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Engine Setup</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LIVE JHARSEWA STATUS RESULT POPUP MODAL (CENTER POPUP) */}
      {syncStatusModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center font-black">
                  <Activity className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Live Jharsewa Status Verification
                  </h3>
                  <p className="text-xs text-blue-600 font-mono font-bold">
                    {syncStatusModal.refNo}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {syncStatusModal.step === 'CHECKING' && (
                  <button
                    type="button"
                    onClick={handleStopAllSync}
                    className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black transition flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
                    title="Running sync process ko rokein aur rasta clear karein"
                  >
                    <StopCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span className="whitespace-nowrap">Stop Sync</span>
                  </button>
                )}
                <button 
                  onClick={() => setSyncStatusModal(prev => ({ ...prev, isOpen: false }))}
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition shrink-0"
                >
                  <X className="w-5 h-5 shrink-0" />
                </button>
              </div>
            </div>

            {/* STEP 1: CHECKING STATE */}
            {syncStatusModal.step === 'CHECKING' && (
              <div className="py-8 text-center space-y-4">
                <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin"></div>
                  <RefreshCw className="w-8 h-8 text-blue-600 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">झारसेवा पोर्टल से स्टेटस जांच जारी है...</h4>
                  <p className="text-xs text-slate-500 mt-1">Connecting to Jharsewa Portal, solving Captcha & querying records...</p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-left space-y-2 max-w-sm mx-auto">
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-bold">Applicant:</span>
                    <span className="font-extrabold text-slate-900">{syncStatusModal.applicantName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-bold">Reference:</span>
                    <span className="font-mono font-bold text-blue-700">{syncStatusModal.refNo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-bold">Previous Status:</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${getStatusBadgeStyle(syncStatusModal.oldStatus)}`}>
                      {syncStatusModal.oldStatus}
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 font-medium animate-pulse">
                  कृपया प्रतीक्षा करें, 5-10 सेकंड में परिणाम दिखाई देगा...
                </p>
              </div>
            )}

            {/* STEP 2: SUCCESS RESULT STATE */}
            {syncStatusModal.step === 'SUCCESS' && (
              <div className="space-y-5">
                {/* Visual Banner based on Status */}
                {syncStatusModal.newStatus?.includes('DELIVERED') ? (
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-center space-y-2 shadow-lg shadow-emerald-500/20">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto shadow-inner">
                      <PartyPopper className="w-8 h-8 text-yellow-300 animate-bounce" />
                    </div>
                    <h4 className="text-lg font-black tracking-tight">🎉 बधाई हो! (Congratulations)</h4>
                    <p className="text-xs text-emerald-100 font-medium">
                      आपका प्रमाण पत्र सफलतापूर्वक बन चुका है और जारी (Issued & Delivered) कर दिया गया है!
                    </p>
                  </div>
                ) : syncStatusModal.newStatus?.includes('REJECTED') ? (
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-rose-500 to-red-600 text-white text-center space-y-2 shadow-lg shadow-rose-500/20">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto shadow-inner">
                      <XCircle className="w-8 h-8 text-white" />
                    </div>
                    <h4 className="text-lg font-black tracking-tight">⚠️ आवेदन अस्वीकृत (Application Rejected)</h4>
                    <p className="text-xs text-rose-100 font-medium">
                      सक्षम अधिकारी द्वारा यह आवेदन अस्वीकृत (Rejected) कर दिया गया है।
                    </p>
                  </div>
                ) : syncStatusModal.newStatus?.includes('WAIT') ? (
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-600 text-slate-950 text-center space-y-2 shadow-lg shadow-amber-500/20">
                    <div className="w-14 h-14 rounded-2xl bg-white/30 backdrop-blur flex items-center justify-center mx-auto shadow-inner">
                      <AlertTriangle className="w-8 h-8 text-slate-900" />
                    </div>
                    <h4 className="text-lg font-black tracking-tight">⏳ आपत्ति / सुधार लंबित (Waiting / Objection)</h4>
                    <p className="text-xs text-slate-900 font-semibold">
                      आवेदन में अधिकारी द्वारा आपत्ति दर्ज की गई है या सुधार की प्रतीक्षा है।
                    </p>
                  </div>
                ) : (
                  <div className="p-5 rounded-2xl bg-gradient-to-r from-sky-600 to-blue-700 text-white text-center space-y-2 shadow-lg shadow-blue-500/20">
                    <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center mx-auto shadow-inner">
                      <Clock className="w-8 h-8 text-white" />
                    </div>
                    <h4 className="text-lg font-black tracking-tight">🔄 आवेदन प्रक्रियाधीन है (Under Process)</h4>
                    <p className="text-xs text-blue-100 font-medium">
                      आवेदन संबंधित अधिकारी स्तर (CI / CO / SDO) पर सक्रिय जांच में है।
                    </p>
                  </div>
                )}

                {/* Status Comparison Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-around gap-2 pt-1">
                    <div className="text-center">
                      <div className="text-[10px] text-slate-400 font-bold mb-1">Previous Status</div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase ${getStatusBadgeStyle(syncStatusModal.oldStatus)}`}>
                        {syncStatusModal.oldStatus || 'INITIATED'}
                      </span>
                    </div>

                    <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />

                    <div className="text-center">
                      <div className="text-[10px] text-emerald-600 font-bold mb-1">Current Live Status</div>
                      <span className={`px-3 py-1 rounded-full text-xs font-black uppercase shadow-xs ${getStatusBadgeStyle(syncStatusModal.newStatus)}`}>
                        {syncStatusModal.newStatus}
                      </span>
                    </div>
                  </div>

                  {syncStatusModal.oldStatus === syncStatusModal.newStatus ? (
                    <p className="text-center text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-200/70">
                      ℹ️ वर्तमान स्थिति में कोई नया बदलाव नहीं हुआ है (Status Unchanged).
                    </p>
                  ) : (
                    <p className="text-center text-[11px] text-emerald-700 font-bold pt-2 border-t border-slate-200/70">
                      ✨ स्थिति सफलतापूर्वक नया अपडेट हो गई है!
                    </p>
                  )}
                </div>

                {/* Applicant Summary Details */}
                <div className="space-y-2 text-xs bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/70 font-medium">
                  <div className="flex justify-between border-b border-slate-200/60 pb-1">
                    <span className="text-slate-500 font-bold">आवेदक का नाम:</span>
                    <span className="font-extrabold text-slate-900">{syncStatusModal.applicantName}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/60 pb-1">
                    <span className="text-slate-500 font-bold">प्रमाण पत्र का प्रकार:</span>
                    <span className="font-black text-blue-700">{getCertFullDisplayName(syncStatusModal.certType)}</span>
                  </div>
                  <div className="flex justify-between border-b border-slate-200/60 pb-1">
                    <span className="text-slate-500 font-bold">मोबाइल नंबर:</span>
                    <span className="font-mono font-bold text-slate-900">{syncStatusModal.mobile || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between pt-0.5">
                    <span className="text-slate-500 font-bold">बकाया राशि (Dues):</span>
                    <span className="font-extrabold text-emerald-700">₹{syncStatusModal.cert?.duesAmount || 0}</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      if (syncStatusModal.cert) {
                        setReceiptModalCert(syncStatusModal.cert);
                      }
                    }}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs transition flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4 text-slate-600" />
                    <span>Print Receipt</span>
                  </button>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={async () => {
                        if (syncStatusModal.cert) {
                          showToast('info', 'Sending WhatsApp Alert', `Sending status update to +91 ${syncStatusModal.cert.mobile}...`);
                          const sent = await sendStatusUpdateWhatsApp(syncStatusModal.cert, syncStatusModal.newStatus);
                          if (sent) {
                            showToast('success', 'WhatsApp Queued', `Status alert queue me jud gaya hai, anti-spam delay ke baad +91 ${syncStatusModal.cert.mobile} par deliver ho jayega!`);
                          } else {
                            showToast('error', 'Send Failed', 'Failed to deliver WhatsApp message.');
                          }
                        }
                      }}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-1.5"
                    >
                      <Send className="w-4 h-4" />
                      <span>Send to WhatsApp</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSyncStatusModal(prev => ({ ...prev, isOpen: false }))}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition"
                    >
                      ठीक है (Close)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: ERROR STATE */}
            {syncStatusModal.step === 'ERROR' && (
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-8 h-8 text-rose-600" />
                </div>
                <div>
                  <h4 className="text-base font-extrabold text-slate-900">स्टेटस सिंक असफल (Sync Failed)</h4>
                  <p className="text-xs text-rose-600 font-bold mt-1 max-w-sm mx-auto">
                    {syncStatusModal.errorReason || 'झारसेवा पोर्टल से स्टेटस प्राप्त नहीं हो सका।'}
                  </p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 text-xs text-slate-600 max-w-sm mx-auto text-left space-y-1">
                  <p className="font-bold text-slate-800">संभावित कारण:</p>
                  <p>• रेफरेंस नंबर सही नहीं है या पोर्टल पर उपलब्ध नहीं है।</p>
                  <p>• झारसेवा का आधिकारिक सर्वर व्यस्त या डाउन है।</p>
                  <p>• लोकल इंजन बैकग्राउंड में चल रहा है या नहीं, जांचें।</p>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (syncStatusModal.cert) {
                        handleSyncSingle(syncStatusModal.cert);
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>दोबारा जांचें (Retry)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSyncStatusModal(prev => ({ ...prev, isOpen: false }))}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                  >
                    बंद करें (Close)
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: ENGINE OFFLINE ERROR STATE */}
            {syncStatusModal.step === 'ENGINE_OFFLINE' && (
              <div className="py-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto shadow-sm">
                  <ShieldAlert className="w-9 h-9 text-rose-600" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">Sync Engine Not Connected!</h4>
                  <p className="text-xs text-rose-600 font-bold mt-1 max-w-sm mx-auto">
                    कृपया सुनिश्चित करें कि लोकल इंजन डाउनलोड है और सही जगह चालू है।
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-700 max-w-md mx-auto text-left space-y-2">
                  <p className="font-extrabold text-slate-900 border-b border-slate-200 pb-1 flex items-center gap-1.5">
                    📌 आवश्यक निर्देश (Required Setup):
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    1. नीचे दिए गए <strong>Download Engine</strong> बटन से ZIP फ़ाइल डाउनलोड करके <code className="bg-amber-100 text-amber-900 px-1 py-0.5 rounded font-mono font-bold">C:\</code> ड्राइव में Extract करें।
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    2. फ़ोल्डर के अंदर <code className="bg-indigo-100 text-indigo-900 px-1 py-0.5 rounded font-mono font-bold">Start_App.bat</code> पर डबल-क्लिक करें ताकि इंजन बैकग्राउंड में कनेक्ट हो जाए।
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    3. इंजन चालू होने के बाद नीचे <strong>Retry Again (दोबारा जांचें)</strong> बटन दबाएं।
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const isNowOnline = await checkLocalEngine();
                      if (isNowOnline && syncStatusModal.cert) {
                        handleSyncSingle(syncStatusModal.cert);
                      } else {
                        showToast('error', 'Engine Still Offline', 'Local Engine Port 5000 पर नहीं चल रहा है। कृपया Start_App.bat चलाएं।');
                      }
                    }}
                    disabled={isCheckingEngine}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isCheckingEngine ? 'animate-spin' : ''}`} />
                    <span>{isCheckingEngine ? 'Checking...' : 'Retry Again (दोबारा जांचें)'}</span>
                  </button>

                  <a
                    href="https://drive.google.com/uc?export=download&id=1uCwW0U--DJ0il6TmgORoghC2NOsNThn6"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Engine</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setSyncStatusModal(prev => ({ ...prev, isOpen: false }))}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                  >
                    बंद करें (Close)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BULK SYNC ALL STATUS RESULT POPUP MODAL (CENTER POPUP) */}
      {bulkSyncModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-2xl w-full shadow-2xl space-y-6 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center font-black">
                  <Zap className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Bulk Jharsewa Status Verification (सभी का स्टेटस चेक)
                  </h3>
                  <p className="text-xs text-indigo-600 font-bold">
                    कुल {bulkSyncModal.totalCount} प्रमाण पत्र लाइव चेक किए जा रहे हैं
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleStopAllSync}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black transition flex items-center gap-1.5 shadow-xs whitespace-nowrap shrink-0"
                  title="Running sync process ko rokein aur rasta clear karein"
                >
                  <StopCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span className="whitespace-nowrap">Stop Sync</span>
                </button>
                <button 
                  onClick={() => setBulkSyncModal(prev => ({ ...prev, isOpen: false }))}
                  className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 transition shrink-0"
                >
                  <X className="w-5 h-5 shrink-0" />
                </button>
              </div>
            </div>

            {/* IF ENGINE IS OFFLINE */}
            {bulkSyncModal.step === 'ENGINE_OFFLINE' ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto shadow-sm">
                  <ShieldAlert className="w-9 h-9 text-rose-600" />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">Sync Engine Not Connected!</h4>
                  <p className="text-xs text-rose-600 font-bold mt-1 max-w-md mx-auto">
                    बल्क सिंक (Bulk Sync) शुरू करने के लिए आपके कंप्यूटर में लोकल इंजन का चलना आवश्यक है।
                  </p>
                </div>

                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs text-slate-700 max-w-md mx-auto text-left space-y-2">
                  <p className="font-extrabold text-slate-900 border-b border-slate-200 pb-1 flex items-center gap-1.5">
                    📌 आवश्यक निर्देश (Required Setup):
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    1. नीचे दिए गए <strong>Download Engine</strong> बटन से ZIP फ़ाइल डाउनलोड करके <code className="bg-amber-100 text-amber-900 px-1 py-0.5 rounded font-mono font-bold">C:\</code> ड्राइव में Extract करें।
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    2. फ़ोल्डर के अंदर <code className="bg-indigo-100 text-indigo-900 px-1 py-0.5 rounded font-mono font-bold">Start_App.bat</code> पर डबल-क्लिक करें ताकि इंजन बैकग्राउंड में कनेक्ट हो जाए।
                  </p>
                  <p className="text-[11px] leading-relaxed">
                    3. इंजन चालू होने के बाद नीचे <strong>Retry Again (दोबारा जांचें)</strong> बटन दबाएं।
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const isNowOnline = await checkLocalEngine();
                      if (isNowOnline) {
                        handleSyncAll();
                      } else {
                        showToast('error', 'Engine Still Offline', 'Local Engine Port 5000 पर नहीं चल रहा है। कृपया Start_App.bat चलाएं।');
                      }
                    }}
                    disabled={isCheckingEngine}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isCheckingEngine ? 'animate-spin' : ''}`} />
                    <span>{isCheckingEngine ? 'Checking...' : 'Retry Again (दोबारा जांचें)'}</span>
                  </button>

                  <a
                    href="https://drive.google.com/uc?export=download&id=1uCwW0U--DJ0il6TmgORoghC2NOsNThn6"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-extrabold text-xs shadow-md transition flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download Engine</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => setBulkSyncModal(prev => ({ ...prev, isOpen: false }))}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
                  >
                    बंद करें (Close)
                  </button>
                </div>
              </div>
            ) : (
              <>
            {/* Progress / Status Counters Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-center">
                <div className="text-[10px] text-blue-600 font-bold uppercase">जांचे गए (Synced)</div>
                <div className="text-xl font-black text-blue-900">
                  {bulkSyncModal.syncedCount} / {bulkSyncModal.totalCount}
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-center">
                <div className="text-[10px] text-emerald-700 font-bold uppercase">बन चुके हैं (Delivered)</div>
                <div className="text-xl font-black text-emerald-700">
                  🎉 {bulkSyncModal.deliveredCount}
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-center">
                <div className="text-[10px] text-amber-700 font-bold uppercase">अपरिवर्तित (No Change)</div>
                <div className="text-xl font-black text-amber-800">
                  {bulkSyncModal.unchangedCount}
                </div>
              </div>

              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-center">
                <div className="text-[10px] text-rose-600 font-bold uppercase">अस्वीकृत / एरर</div>
                <div className="text-xl font-black text-rose-700">
                  {bulkSyncModal.rejectedCount + bulkSyncModal.errorCount}
                </div>
              </div>
            </div>

            {/* Special Congratulations Card if any delivered */}
            {bulkSyncModal.deliveredCount > 0 && (
              <div className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white flex items-center gap-3 shadow-md">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
                  <PartyPopper className="w-6 h-6 text-yellow-300 animate-bounce" />
                </div>
                <div className="text-xs">
                  <div className="font-extrabold text-sm">🎉 बधाई हो! कुल {bulkSyncModal.deliveredCount} प्रमाण पत्र बन चुके हैं!</div>
                  <div className="text-emerald-100 font-medium">इनका नया स्टेटस जारी कर दिया गया है। आप नीचे से सीधे व्हाट्सएप पर अलर्ट भेज सकते हैं।</div>
                </div>
              </div>
            )}

            {/* Loading / Status indication */}
            {bulkSyncModal.step === 'CHECKING' && (
              <div className="flex items-center justify-center gap-2 py-2 text-xs font-bold text-indigo-700 bg-indigo-50/70 border border-indigo-200/60 rounded-xl">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
                <span>झारसेवा पोर्टल से एक-एक करके ऑटोमेटिक स्टेटस फेच हो रहा है, कृपया प्रतीक्षा करें...</span>
              </div>
            )}

            {/* Scrollable Items List */}
            <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[42vh] pr-1">
              {bulkSyncModal.items.map((item, idx) => (
                <div 
                  id={`bulk-sync-item-${item.id}`}
                  key={item.id || idx}
                  className={`p-3.5 rounded-2xl border transition text-xs ${
                    item.newStatus?.includes('DELIVERED')
                      ? 'bg-emerald-50/60 border-emerald-300'
                      : item.newStatus?.includes('REJECTED')
                      ? 'bg-rose-50/60 border-rose-300'
                      : item.status === 'ERROR'
                      ? 'bg-red-50/50 border-red-200'
                      : item.status === 'PROCESSING'
                      ? 'bg-indigo-50/50 border-indigo-300 ring-1 ring-indigo-400'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-black">
                        {idx + 1}
                      </span>
                      <span className="font-extrabold text-slate-900">{item.applicantName}</span>
                      <span className="text-blue-700 font-mono font-bold text-[11px]">({item.refNo})</span>
                    </div>

                    <div className="flex items-center gap-2">
                      {item.status === 'PROCESSING' && (
                        <span className="flex items-center gap-1 text-[10px] text-indigo-600 font-bold bg-indigo-100 px-2 py-0.5 rounded-full animate-pulse">
                          <RefreshCw className="w-3 h-3 animate-spin" />
                          <span>जांच जारी...</span>
                        </span>
                      )}
                      {item.status === 'PENDING' && (
                        <span className="text-[10px] text-slate-400 font-bold bg-slate-100 px-2 py-0.5 rounded-full">
                          कतार में (Queued)
                        </span>
                      )}
                      {item.status === 'SUCCESS' && (
                        <span className="flex items-center gap-1 text-[10px] text-emerald-700 font-bold bg-emerald-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>जांच पूर्ण</span>
                        </span>
                      )}
                      {item.status === 'ERROR' && (
                        <span className="text-[10px] text-rose-700 font-bold bg-rose-100 px-2 py-0.5 rounded-full">
                          त्रुटि (Error)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Status Comparison Line */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="text-slate-500 font-medium">पुराना:</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${getStatusBadgeStyle(item.oldStatus)}`}>
                        {item.oldStatus}
                      </span>
                      
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

                      <span className="text-slate-500 font-medium">नया:</span>
                      {item.newStatus ? (
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${getStatusBadgeStyle(item.newStatus)}`}>
                            {item.newStatus}
                          </span>
                          {item.newStatus !== item.oldStatus && (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-xs animate-bounce" title="New Update!">
                              ✨ NEW
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-400 font-bold text-[10px]">जांच हो रही है...</span>
                      )}
                    </div>

                    {/* Quick WhatsApp Button if delivered or updated */}
                    {item.newStatus && item.mobile && (
                      <button
                        type="button"
                        onClick={async () => {
                          showToast('info', 'Sending WhatsApp Alert', `Sending status update to +91 ${item.mobile}...`);
                          const sent = await sendStatusUpdateWhatsApp(item.cert || item, item.newStatus);
                          if (sent) {
                            showToast('success', 'WhatsApp Queued', `Status alert queue me lag gaya hai (+91 ${item.mobile})!`);
                          } else {
                            showToast('error', 'Send Failed', 'Failed to deliver WhatsApp message.');
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-[10px] flex items-center gap-1 transition shadow-xs"
                      >
                        <Send className="w-3 h-3" />
                        <span>Send WhatsApp</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div className="text-xs text-slate-500 font-medium">
                {bulkSyncModal.step === 'SUCCESS' ? (
                  <span className="text-emerald-700 font-bold">✅ सभी प्रमाण पत्रों की जांच पूरी हो चुकी है।</span>
                ) : (
                  <span>⏳ बैकग्राउंड में प्रोसेस चल रहा है...</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBulkSyncModal(prev => ({ ...prev, isOpen: false }))}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md transition"
                >
                  ठीक है (Close)
                </button>
              </div>
            </div>
          </>
        )}

          </div>
        </div>
      )}

      {/* FREE TRIAL 5 ENTRIES LIMIT REACHED UPGRADE MODAL */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-5 text-center">
            <div className="w-16 h-16 rounded-3xl bg-amber-100 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-sm text-2xl">
              ⚡
            </div>

            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black uppercase tracking-wider mb-2">
                Free Trial Quota Exhausted (5/5 Entries)
              </div>
              <h3 className="text-xl font-black text-slate-900">
                फ़्री ट्रायल लिमिट समाप्त हो गई है!
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                आपके फ़्री ट्रायल अकाउंट में दी गई सभी <strong>5 मुफ़्त सर्टिफिकेट एंट्रियाँ</strong> पूरी हो चुकी हैं। आगे नए सर्टिफिकेट्स जोड़ने के लिए कृपया अपना प्लान अपग्रेड करें।
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2.5 text-xs text-slate-700">
              <div className="font-extrabold text-slate-900 border-b border-slate-200 pb-1.5 flex items-center justify-between">
                <span>सक्रिय प्लान (Current Plan):</span>
                <span className="text-amber-700 uppercase font-black">Free Trial (5 Entries)</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">कुल दर्ज एंट्रियाँ:</span>
                <span className="font-bold text-slate-900">{certificates.length} Entries</span>
              </div>
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-slate-500">अधिकतम मुफ़्त सीमा:</span>
                <span className="font-bold text-slate-900">5 Entries Max</span>
              </div>
              <p className="text-[11px] text-blue-700 font-bold pt-1">
                📞 प्लान रिन्यू या अपग्रेड करने के लिए एडमिन (7781931880) से संपर्क करें।
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href="https://wa.me/917781931880?text=Hello%20Admin,%20my%20Free%20Trial%20limit%20of%205%20entries%20is%20completed.%20Please%20upgrade%20my%20subscription%20plan."
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-xs shadow-md transition flex items-center gap-2"
              >
                <span>💬 WhatsApp Admin (Upgrade Plan)</span>
              </a>

              <button
                type="button"
                onClick={() => setShowUpgradeModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
              >
                बंद करें (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PLAN EXPIRED POPUP MODAL */}
      {showExpiredModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-rose-200 rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-2xl space-y-5 text-center">
            <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center mx-auto shadow-sm text-2xl">
              🚫
            </div>

            <div>
              <div className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-900 border border-rose-300 text-xs font-black uppercase tracking-wider mb-2">
                Subscription Plan Expired
              </div>
              <h3 className="text-xl font-black text-slate-900">
                सॉफ्टवेयर सदस्यता समाप्त हो चुकी है!
              </h3>
              <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                आपकी सॉफ्टवेयर वैधता (Validity) समाप्त हो चुकी है। इस स्थिति में <strong>नया सर्टिफिकेट जोड़ना (New Entry)</strong>, <strong>एडिट/डिलीट</strong> और <strong>व्हाट्सएप स्टेटस अलर्ट्स</strong> बंद कर दिए गए हैं।
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-left text-xs text-emerald-900 font-medium">
              ✅ <strong>पुराने डेटा का सिंक चालू है:</strong> आपके द्वारा पहले दर्ज किए गए सभी पुराने सर्टिफिकेट्स का झारसेवा लाइव स्टेटस सिंक हमेशा की तरह निर्बाध रूप से चालू रहेगा।
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowExpiredModal(false);
                  setActiveTab('profile');
                }}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs shadow-md transition flex items-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 fill-slate-950" />
                <span>अपग्रेड / रिन्यू करें (Upgrade Plan)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowExpiredModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition"
              >
                बंद करें (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Dues Before Marking Certificate as Given Modal */}
      {pendingHandoverCert && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-2xl font-black">
              ₹
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">बकाया राशि बाकी है (Dues Pending)</h3>
              <p className="text-xs text-slate-600 mt-1">
                <strong>{pendingHandoverCert.applicantName}</strong> ({pendingHandoverCert.refNo}) ko <strong>Given</strong> mark karne se pehle baki payment clear karein.
              </p>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 text-xs space-y-1.5 text-left">
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Total Fee:</span>
                <span className="font-bold text-slate-900">₹{Number(pendingHandoverCert.totalFee) || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-semibold">Already Paid:</span>
                <span className="font-bold text-emerald-700">₹{Number(pendingHandoverCert.paidAmount) || 0}</span>
              </div>
              <div className="flex justify-between border-t border-rose-200 pt-1.5 text-sm">
                <span className="text-rose-700 font-extrabold">Remaining Dues:</span>
                <span className="font-black text-rose-700">
                  ₹{Number(pendingHandoverCert.duesAmount ?? Math.max(0, (Number(pendingHandoverCert.totalFee) || 0) - (Number(pendingHandoverCert.paidAmount) || 0)))}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleConfirmClearDuesAndHandover}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition cursor-pointer"
              >
                ✓ Clear Dues & Mark Given
              </button>
              <button
                type="button"
                onClick={() => setPendingHandoverCert(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Certificate PDF Download Progress Popup Modal */}
      {downloadPdfModal.isOpen && (
        <div className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            {downloadPdfModal.step === 'DOWNLOADING' && (
              <>
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <RefreshCw className="w-7 h-7 animate-spin" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-900">Certificate PDF डाउनलोड हो रहा है...</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    <strong>{downloadPdfModal.applicantName}</strong> ({downloadPdfModal.refNo})
                  </p>
                </div>
                <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-3 text-xs font-bold text-indigo-800">
                  ⏳ झारसेवा पोर्टल से English Certificate PDF फेच हो रहा है, कृपया प्रतीक्षा करें...
                </div>
              </>
            )}

            {downloadPdfModal.step === 'SUCCESS' && (
              <>
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-emerald-800">PDF डाउनलोड पूर्ण!</h3>
                  <p className="text-xs text-slate-600 mt-1 break-all font-mono font-bold">
                    {downloadPdfModal.fileName}
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  {downloadPdfModal.blobUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        const win = window.open(downloadPdfModal.blobUrl, '_blank');
                        if (win) {
                          win.addEventListener('load', () => {
                            try { win.print(); } catch (e) {}
                          });
                        }
                      }}
                      className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-black text-xs shadow-md transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Open / Print PDF</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDownloadPdfModal(prev => ({ ...prev, isOpen: false }))}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md transition cursor-pointer"
                  >
                    ठीक है (Close)
                  </button>
                </div>
              </>
            )}

            {downloadPdfModal.step === 'ERROR' && (
              <>
                <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
                  <XCircle className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-rose-800">PDF डाउनलोड नहीं हो सका</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    <strong>{downloadPdfModal.applicantName}</strong> ({downloadPdfModal.refNo})
                  </p>
                </div>
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-3 text-xs font-bold text-rose-800 break-words">
                  {downloadPdfModal.errorReason}
                </div>
                <div className="flex items-center justify-center gap-3 pt-1">
                  {downloadPdfModal.cert && (
                    <button
                      type="button"
                      onClick={() => handleDownloadCertPdf(downloadPdfModal.cert, false)}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-xs shadow-md transition cursor-pointer"
                    >
                      Retry
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDownloadPdfModal(prev => ({ ...prev, isOpen: false }))}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs transition cursor-pointer"
                  >
                    बंद करें (Close)
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
