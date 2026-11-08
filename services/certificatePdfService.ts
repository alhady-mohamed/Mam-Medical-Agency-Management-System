import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Certificate, CertificateTemplate } from '../types';

/**
 * Replaces dynamic placeholders like {{student_name}}, {{recipient_name}}, {{issue_date}}
 * with actual values in the HTML template.
 */
export const renderTemplateHTML = (
  html: string,
  variables: Record<string, string>
): string => {
  let output = html;
  Object.entries(variables).forEach(([key, value]) => {
    // Matches {{key}} with optional whitespace inside braces
    const pattern = new RegExp(`{{\\s*${key}\\s*}}`, 'gi');
    output = output.replace(pattern, value || '');
  });
  return output;
};

/**
 * Builds the map of placeholder variables from an existing Certificate record.
 */
export const getCertificateVariables = (
  cert: Certificate,
  qrCodeUrl: string = '',
  institutionName: string = 'EduBahsane University & Academic Registry'
): Record<string, string> => {
  const primarySig = cert.signatories?.[0] || { name: 'Prof. Dr. Dahir Shire', title: 'President & Vice-Chancellor' };
  const secondarySig = cert.signatories?.[1] || { name: 'Dr. Ahmed Koshin', title: 'University Chief Registrar' };

  const qrImg = qrCodeUrl 
    ? `<img src="${qrCodeUrl}" alt="QR Verification" style="width:100%;height:100%;object-fit:contain;display:block;" />` 
    : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#f1f5f9;font-size:8px;font-family:monospace;color:#64748b;border:1px dashed #cbd5e1;">VERIFIED</div>`;

  return {
    student_name: cert.recipientName,
    recipient_name: cert.recipientName,
    student_id: cert.recipientNationalId || cert.recipientId || 'N/A',
    recipient_id: cert.recipientId || cert.recipientNationalId || 'N/A',
    national_id: cert.recipientNationalId || 'N/A',
    recipient_email: cert.recipientEmail || '',
    degree_title: cert.titleOrDegree,
    title: cert.titleOrDegree,
    course_name: cert.titleOrDegree,
    certificate_type: cert.certificateType.toUpperCase(),
    major_field: cert.majorOrField || '',
    faculty_name: cert.faculty || '',
    program_name: cert.program || cert.majorOrField || '',
    honors_grade: cert.honorsOrGrade || '',
    dissertation_thesis: cert.dissertationOrThesis || '',
    course_code: cert.courseCode || '',
    citation: cert.citation,
    issue_date: cert.issueDate,
    date: cert.issueDate,
    graduation_date: cert.graduationDate || cert.issueDate,
    institution_name: cert.institutionName || institutionName,
    university_name: cert.institutionName || institutionName,
    serial_number: cert.serialNumber,
    verification_code: cert.verificationCode,
    hash: cert.verificationCode,
    qr_code: qrImg,
    signatory_1_name: primarySig.name,
    signatory_1_title: primarySig.title,
    signatory_2_name: secondarySig.name,
    signatory_2_title: secondarySig.title
  };
};

/**
 * Returns mock/sample variables for real-time live preview in the template designer.
 */
export const getSampleVariables = (
  institutionName: string = 'EduBahsane University & Academic Registry',
  qrCodeUrl: string = ''
): Record<string, string> => {
  const qrImg = qrCodeUrl
    ? `<img src="${qrCodeUrl}" alt="QR Verification" style="width:100%;height:100%;object-fit:contain;display:block;" />`
    : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;background:#f8fafc;font-size:8px;font-family:monospace;color:#475569;border:1px dashed #94a3b8;border-radius:4px;">QR VERIFY</div>`;

  return {
    student_name: 'Eng. Sharmaake Abdi Warsame',
    recipient_name: 'Eng. Sharmaake Abdi Warsame',
    student_id: 'SO-STU-2026-8819',
    recipient_id: 'SO-STU-2026-8819',
    national_id: 'SO-NID-772910',
    recipient_email: 'sharmaake.warsame@university.edu',
    degree_title: 'Higher National Diploma in Network Engineering & Cloud Infrastructure',
    title: 'Higher National Diploma in Network Engineering & Cloud Infrastructure',
    course_name: 'Advanced Full-Stack Systems & Distributed Computing',
    certificate_type: 'DIPLOMA',
    major_field: 'Enterprise Cloud Architecture & Cybersecurity',
    faculty_name: 'Faculty of Engineering & Computing Sciences',
    program_name: 'Software & Network Engineering',
    honors_grade: 'First Class Distinction (GPA 3.92 / 4.00)',
    dissertation_thesis: 'High-Throughput Fault-Tolerant Microservice Architectures in Low-Bandwidth Environments',
    course_code: 'NET-402',
    citation: 'Having fulfilled all academic requirements, practical laboratory assessments, and institutional examinations with distinction, this credential is conferred with all honors, privileges, and rights pertaining thereto.',
    issue_date: new Date().toISOString().split('T')[0],
    date: new Date().toISOString().split('T')[0],
    graduation_date: new Date().toISOString().split('T')[0],
    institution_name: institutionName,
    university_name: institutionName,
    serial_number: 'EDU-DIP-2026-0428',
    verification_code: 'VER-8821-DIP-99',
    hash: 'VER-8821-DIP-99',
    qr_code: qrImg,
    signatory_1_name: 'Prof. Dr. Dahir Shire',
    signatory_1_title: 'President & Vice-Chancellor',
    signatory_2_name: 'Dr. Ahmed Koshin',
    signatory_2_title: 'University Chief Registrar'
  };
};

/**
 * High-quality PDF exporter using html2canvas and jsPDF.
 * Exports any DOM element representing an HTML/CSS certificate to an A4 PDF
 * with high DPI rendering, preserved background colors, shadows, and fonts.
 */
export const exportElementToPDF = async (
  element: HTMLElement,
  filename: string,
  orientation: 'landscape' | 'portrait' = 'landscape'
): Promise<void> => {
  try {
    // 1. Capture element via html2canvas with 2.5x scale for high DPI print clarity
    const canvas = await html2canvas(element, {
      scale: 2.5,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
      allowTaint: true
    });

    // 2. Initialize jsPDF in A4 format with specified orientation
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: 'a4',
      compress: true
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // 3. Convert canvas to PNG data
    const imgData = canvas.toDataURL('image/png', 1.0);

    // 4. Calculate aspect ratio to fit the page with thin neat margins
    const margin = 5; // 5mm margin
    const maxWidth = pageWidth - margin * 2;
    const maxHeight = pageHeight - margin * 2;

    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = Math.min(maxWidth / imgWidth, maxHeight / imgHeight);

    const renderWidth = imgWidth * ratio;
    const renderHeight = imgHeight * ratio;

    const posX = margin + (maxWidth - renderWidth) / 2;
    const posY = margin + (maxHeight - renderHeight) / 2;

    pdf.addImage(imgData, 'PNG', posX, posY, renderWidth, renderHeight, undefined, 'FAST');
    pdf.save(filename.endsWith('.pdf') ? filename : `${filename}.pdf`);
  } catch (error) {
    console.error('Failed to export certificate PDF via canvas:', error);
    throw error;
  }
};

/**
 * Direct vector-based high-res PDF generator for the classical Senate Diploma parchment.
 */
export const exportClassicVectorPDF = (
  cert: Certificate,
  institutionName: string = 'EduBahsane University & Academic Registry'
): void => {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Background color: Cream Parchment
  doc.setFillColor(253, 252, 248);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Outer Decorative Gold Border
  doc.setDrawColor(180, 130, 40);
  doc.setLineWidth(3);
  doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

  // Inner Thin Security Border
  doc.setDrawColor(30, 58, 138);
  doc.setLineWidth(0.8);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

  // Corner Ornaments
  doc.setFillColor(180, 130, 40);
  const corners = [
    [12, 12], [pageWidth - 12, 12], 
    [12, pageHeight - 12], [pageWidth - 12, pageHeight - 12]
  ];
  corners.forEach(([cx, cy]) => {
    doc.circle(cx, cy, 2, 'F');
  });

  // University Header
  doc.setTextColor(30, 58, 138);
  doc.setFont('times', 'bold');
  doc.setFontSize(24);
  doc.text(institutionName.toUpperCase(), pageWidth / 2, 28, { align: 'center' });

  doc.setFont('times', 'italic');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Institutional Senate & Academic Registry • Official Academic Credential', pageWidth / 2, 34, { align: 'center' });

  // Certificate Category Title
  let headline = 'DIPLOMA OF HIGHER EDUCATION';
  if (cert.certificateType === 'doctorate') headline = 'DEGREE OF DOCTOR OF PHILOSOPHY';
  else if (cert.certificateType === 'master') headline = 'DEGREE OF MASTER OF SCIENCE';
  else if (cert.certificateType === 'bachelor') headline = 'DEGREE OF BACHELOR OF SCIENCE';
  else if (cert.certificateType === 'course') headline = 'CERTIFICATE OF MODULAR COMPLETION';
  else if (cert.certificateType === 'honorary') headline = 'CERTIFICATE OF HONORARY DISTINCTION (SHAHAADO SHARAF)';

  doc.setFont('times', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(180, 130, 40);
  doc.text(headline, pageWidth / 2, 46, { align: 'center' });

  // Conferral formula
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text('The Senate and Academic Council of the University, upon the recommendation of the Faculty, hereby confers upon', pageWidth / 2, 56, { align: 'center' });

  // Recipient Name
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(15, 23, 42);
  doc.text(cert.recipientName.toUpperCase(), pageWidth / 2, 70, { align: 'center' });

  // Horizontal decorative underline under name
  doc.setDrawColor(180, 130, 40);
  doc.setLineWidth(0.6);
  doc.line(pageWidth / 2 - 60, 74, pageWidth / 2 + 60, 74);

  // Title / Degree Name
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 58, 138);
  doc.text(cert.titleOrDegree, pageWidth / 2, 85, { align: 'center' });

  // Major & Faculty
  if (cert.majorOrField || cert.faculty) {
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    const sub = [cert.majorOrField, cert.faculty].filter(Boolean).join(' • ');
    doc.text(sub, pageWidth / 2, 92, { align: 'center' });
  }

  // Honors
  if (cert.honorsOrGrade) {
    doc.setFont('times', 'bolditalic');
    doc.setFontSize(11);
    doc.setTextColor(180, 130, 40);
    doc.text(`Honors & Distinction: ${cert.honorsOrGrade}`, pageWidth / 2, 100, { align: 'center' });
  }

  // Dissertation/Thesis if applicable
  if (cert.dissertationOrThesis) {
    doc.setFont('times', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Dissertation Defense: "${cert.dissertationOrThesis}"`, pageWidth / 2, 108, { align: 'center' });
  }

  // Official Citation
  doc.setFont('times', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const splitCitation = doc.splitTextToSize(cert.citation, 220);
  doc.text(splitCitation, pageWidth / 2, 118, { align: 'center' });

  // Signatories (Bottom Area)
  const sigY = 158;
  const sig1X = 55;
  const sig2X = pageWidth - 55;

  // Signatory 1
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.5);
  doc.line(sig1X - 35, sigY, sig1X + 35, sigY);
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(cert.signatories?.[0]?.name || 'Prof. Dr. Dahir Shire', sig1X, sigY + 5, { align: 'center' });
  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(cert.signatories?.[0]?.title || 'President & Vice-Chancellor', sig1X, sigY + 10, { align: 'center' });

  // Signatory 2
  doc.line(sig2X - 35, sigY, sig2X + 35, sigY);
  doc.setFont('times', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(cert.signatories?.[1]?.name || 'Dr. Ahmed Koshin', sig2X, sigY + 5, { align: 'center' });
  doc.setFont('times', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(cert.signatories?.[1]?.title || 'University Chief Registrar', sig2X, sigY + 10, { align: 'center' });

  // Center Official Embossed Seal
  doc.setFillColor(254, 243, 199);
  doc.circle(pageWidth / 2, sigY + 2, 16, 'F');
  doc.setDrawColor(180, 130, 40);
  doc.setLineWidth(1);
  doc.circle(pageWidth / 2, sigY + 2, 16, 'S');
  doc.setFont('times', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(180, 130, 40);
  doc.text('OFFICIAL SEAL', pageWidth / 2, sigY + 1, { align: 'center' });
  doc.text('ACADEMIC REGISTRY', pageWidth / 2, sigY + 5, { align: 'center' });

  // Footer Serial & Security Barcode
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(`SERIAL: ${cert.serialNumber} • CODE: ${cert.verificationCode} • CONFERRED: ${cert.issueDate}`, pageWidth / 2, pageHeight - 16, { align: 'center' });

  doc.save(`Credential_${cert.serialNumber}_${cert.recipientName.replace(/\s+/g, '_')}.pdf`);
};
