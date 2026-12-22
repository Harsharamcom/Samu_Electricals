import * as XLSX from 'xlsx';

export function exportEnquiryToExcel(entry) {
  const rows = [
    { Field: 'Reference ID', Value: entry.refId },
    { Field: 'Date / Time', Value: entry.timestamp },
    { Field: 'Name', Value: entry.name },
    { Field: 'Phone', Value: entry.phone },
    { Field: 'Email', Value: entry.email || 'Not provided' },
    { Field: 'Product / Requirement', Value: entry.requirement },
    { Field: 'Preferred Brand', Value: entry.brand || 'Any preferred brand' },
    { Field: 'Quantity', Value: entry.quantity || 'Not specified' },
    { Field: 'Status', Value: entry.status || 'new' },
    { Field: 'Message', Value: entry.message || 'None' },
  ];

  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet['!cols'] = [{ wch: 24 }, { wch: 68 }];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Enquiry');
  XLSX.writeFile(workbook, `Samu-Electricals-Enquiry-${entry.refId}.xlsx`);
}

export function exportAllEnquiriesToExcel(entries) {
  const rows = entries.map((e) => ({
    Reference: e.refId,
    Date: e.timestamp,
    Name: e.name,
    Phone: e.phone,
    Email: e.email || '',
    Requirement: e.requirement,
    Brand: e.brand || '',
    Quantity: e.quantity || '',
    Status: e.status || 'new',
    'Email Sent': e.emailSent ? 'Yes' : 'No',
    Message: e.message || '',
    'Admin Note': e.adminNote || '',
  }));

  const sheet = XLSX.utils.json_to_sheet(rows);
  sheet['!cols'] = [
    { wch: 14 },
    { wch: 20 },
    { wch: 20 },
    { wch: 16 },
    { wch: 24 },
    { wch: 28 },
    { wch: 18 },
    { wch: 14 },
    { wch: 12 },
    { wch: 11 },
    { wch: 40 },
    { wch: 28 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'Quotations');
  const stamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(workbook, `Samu-Electricals-Quotations-${stamp}.xlsx`);
}
