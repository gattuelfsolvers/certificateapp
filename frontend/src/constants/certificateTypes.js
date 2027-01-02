export const CURRENT_YEAR = new Date().getFullYear();

export function getDynamicRefPrefix(prefixOrCode, entryDate) {
  let year = new Date().getFullYear();
  if (entryDate) {
    const parsed = new Date(entryDate);
    if (!isNaN(parsed.getTime())) year = parsed.getFullYear();
  }
  const str = String(prefixOrCode || 'JHIC').trim();
  if (/\/\d{4}\//.test(str)) {
    return str.replace(/\/\d{4}\//, `/${year}/`);
  }
  const baseCode = str.replace(/\/+$/, '').split('/')[0] || 'JHIC';
  return `${baseCode}/${year}/`;
}

export const CERTIFICATE_CATEGORIES = [
  {
    id: 'income',
    name: 'INCOME',
    title: 'Income Certificate (आय प्रमाण पत्र)',
    icon: 'FileText',
    color: 'emerald',
    subServices: [
      { code: 'JHIC', name: 'INC (Income Certificate)', prefix: `JHIC/${CURRENT_YEAR}/`, defaultFee: 100 }
    ]
  },
  {
    id: 'caste',
    name: 'CASTE',
    title: 'Caste Certificate (जाति प्रमाण पत्र)',
    icon: 'Shield',
    color: 'purple',
    subServices: [
      { code: 'JHCBC', name: 'JHCBC (Caste Certificate BC-1 / BC-2)', prefix: `JHCBC/${CURRENT_YEAR}/`, defaultFee: 100 },
      { code: 'JHNBC', name: 'JHNBC (Non-Creamy Layer Caste Certificate)- CO Level', prefix: `JHNBC/${CURRENT_YEAR}/`, defaultFee: 100 },
      { code: 'JHCSC', name: 'JHCSC (Scheduled Caste Certificate SC)- CO Level', prefix: `JHCSC/${CURRENT_YEAR}/`, defaultFee: 100 },
      { code: 'JHCST', name: 'JHCST (Scheduled Tribe Certificate ST)- Co Level', prefix: `JHCST/${CURRENT_YEAR}/`, defaultFee: 100 }
    ]
  },
  {
    id: 'residential',
    name: 'RESIDENTIAL',
    title: 'Residential Certificate (आवासीय प्रमाण पत्र)',
    icon: 'Home',
    color: 'blue',
    subServices: [
      { code: 'JHLRCO', name: 'JHLRCO (Local Resident Certificate CO)- CO Level', prefix: `JHLRCO/${CURRENT_YEAR}/`, defaultFee: 100 },
      { code: 'JHRES', name: 'JHRES (Residential Certificate)- SDO Level', prefix: `JHRES/${CURRENT_YEAR}/`, defaultFee: 100 }
    ]
  },
  {
    id: 'obc',
    name: 'OBC',
    title: 'OBC Certificate (अन्य पिछड़ा वर्ग)',
    icon: 'Award',
    color: 'fuchsia',
    subServices: [
      { code: 'JHCOB', name: 'JHCOB (OBC Central Format Certificate)- CO Level', prefix: `JHCOB/${CURRENT_YEAR}/`, defaultFee: 100 },
      { code: 'JHOBCH', name: 'JHOBCH (OBC State Format Certificate)- SDO/DC Level', prefix: `JHOBCH/${CURRENT_YEAR}/`, defaultFee: 100 }
    ]
  },
  {
    id: 'ews',
    name: 'EWS',
    title: 'EWS Certificate (ई.डब्ल्यू.एस. प्रमाण पत्र)',
    icon: 'CheckCircle',
    color: 'teal',
    subServices: [
      { code: 'JHEWS', name: 'JHEWS (EWS Central Certificate)- Co level', prefix: `JHEWS/${CURRENT_YEAR}/`, defaultFee: 100 },
      { code: 'JHEWSH', name: 'JHEWSH (EWS State Certificate)- SDO/DC Level', prefix: `JHEWSH/${CURRENT_YEAR}/`, defaultFee: 100 }
    ]
  },
  {
    id: 'marriage',
    name: 'MARRIAGE',
    title: 'Marriage Certificate (विवाह पंजीकरण)',
    icon: 'Heart',
    color: 'rose',
    subServices: [
      { code: 'JHMGR', name: 'Marriage Registration Certificate (JHMGR)', prefix: `JHMGR/${CURRENT_YEAR}/`, defaultFee: 200 }
    ]
  },
  {
    id: 'pancard',
    name: 'PAN CARD',
    title: 'PAN Card Services (पैन कार्ड)',
    icon: 'CreditCard',
    color: 'amber',
    subServices: [
      { code: 'PANNEW', name: 'New PAN Card Application (PANNEW)', prefix: `PANNEW/${CURRENT_YEAR}/`, defaultFee: 200 },
      { code: 'PANUPD', name: 'PAN Card Correction / Update (PANUPD)', prefix: `PANUPD/${CURRENT_YEAR}/`, defaultFee: 200 }
    ]
  }
];
