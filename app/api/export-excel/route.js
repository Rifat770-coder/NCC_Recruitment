import { NextResponse } from 'next/server';
import { Client, Databases, Query } from 'node-appwrite';
import ExcelJS from 'exceljs';

const ENDPOINT   = process.env.APPWRITE_ENDPOINT;
const PROJECT_ID = process.env.APPWRITE_PROJECT_ID;
const API_KEY    = process.env.APPWRITE_API_KEY;
const DB_ID      = process.env.APPWRITE_DATABASE_ID;
const COL_ID     = process.env.APPWRITE_COLLECTION_ID;
const BUCKET_ID  = process.env.APPWRITE_STORAGE_BUCKET_ID;

function getDB() {
  const client = new Client()
    .setEndpoint(ENDPOINT)
    .setProject(PROJECT_ID)
    .setKey(API_KEY);
  return new Databases(client);
}

/** Fetch a file from Appwrite Storage → Buffer */
async function fetchPhotoBuffer(fileId) {
  try {
    const url = `${ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${fileId}/view?project=${PROJECT_ID}`;
    const res = await fetch(url, {
      headers: { 'X-Appwrite-Project': PROJECT_ID, 'X-Appwrite-Key': API_KEY },
    });
    if (!res.ok) return null;
    const ab = await res.arrayBuffer();
    return { buffer: Buffer.from(ab), contentType: res.headers.get('content-type') || 'image/jpeg' };
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const databases = getDB();

    // Fetch all applications (up to 500)
    const response = await databases.listDocuments(DB_ID, COL_ID, [
      Query.limit(500),
      Query.orderDesc('$createdAt'),
    ]);

    const apps = response.documents;

    // ── Build Excel workbook ──
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'NCC Admin';
    workbook.created = new Date();

    const sheet = workbook.addWorksheet('Applications', {
      pageSetup: { orientation: 'landscape', fitToPage: true },
    });

    // ── Column definitions ──
    sheet.columns = [
      { header: 'App Number',       key: 'appNum',    width: 18 },
      { header: 'Name',             key: 'name',      width: 25 },
      { header: 'Student ID',       key: 'studentId', width: 14 },
      { header: 'Department',       key: 'dept',      width: 12 },
      { header: 'Email',            key: 'email',     width: 30 },
      { header: 'WhatsApp',         key: 'phone',     width: 15 },
      { header: 'Application Date', key: 'appDate',   width: 16 },
      { header: 'Skills & Interests', key: 'skills',  width: 35 },
      { header: 'Prior Knowledge',  key: 'prior',     width: 30 },
      { header: 'Why Join NCC',     key: 'why',       width: 35 },
      { header: 'Submitted On',     key: 'submitted', width: 20 },
      { header: 'Photo',            key: 'photo',     width: 14 },
    ];

    // ── Header row styling ──
    const headerRow = sheet.getRow(1);
    headerRow.height = 22;
    headerRow.eachCell((cell) => {
      cell.fill   = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
      cell.font   = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 };
      cell.border = {
        bottom: { style: 'thin', color: { argb: 'FFCCCCCC' } },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: false };
    });

    // ── Add rows ──
    const PHOTO_ROW_HEIGHT = 60; // px-ish in Excel points

    for (let i = 0; i < apps.length; i++) {
      const app = apps[i];
      const rowIndex = i + 2; // row 1 = header

      const row = sheet.addRow({
        appNum:    app.ApplicationNumber || '',
        name:      app.Name              || '',
        studentId: app.StudentID         || '',
        dept:      app.Department        || '',
        email:     app.EmailAddress      || '',
        phone:     app.PhoneNumber       || '',
        appDate:   app.ApplicationDate   || '',
        skills:    app.SkillsInterests   || '',
        prior:     app.PriorKnowledge    || '',
        why:       app.Whyjoinncc        || '',
        submitted: new Date(app.$createdAt).toLocaleString('en-BD', { timeZone: 'Asia/Dhaka' }),
        photo:     '',
      });

      row.height = PHOTO_ROW_HEIGHT;

      // Zebra striping
      if (i % 2 === 1) {
        row.eachCell({ includeEmpty: true }, (cell) => {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5FF' } };
        });
      }

      row.alignment = { vertical: 'middle', wrapText: true };

      // ── Embed photo thumbnail ──
      if (app.PhotoFileID) {
        const photo = await fetchPhotoBuffer(app.PhotoFileID);
        if (photo) {
          const ext = photo.contentType.includes('png') ? 'png' : 'jpeg';
          const imageId = workbook.addImage({
            buffer: photo.buffer,
            extension: ext,
          });

          // Photo column is index 11 (L), rows are 1-indexed
          sheet.addImage(imageId, {
            tl: { col: 11, row: rowIndex - 1 },   // top-left (0-indexed)
            br: { col: 12, row: rowIndex },         // bottom-right
            editAs: 'oneCell',
          });
        } else {
          sheet.getCell(`L${rowIndex}`).value = 'N/A';
        }
      } else {
        sheet.getCell(`L${rowIndex}`).value = 'No Photo';
        sheet.getCell(`L${rowIndex}`).alignment = { vertical: 'middle', horizontal: 'center' };
        sheet.getCell(`L${rowIndex}`).font = { color: { argb: 'FF999999' }, italic: true };
      }
    }

    // ── Freeze header row ──
    sheet.views = [{ state: 'frozen', ySplit: 1 }];

    // ── Auto-filter on header ──
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to:   { row: 1, column: 12 },
    };

    // ── Generate buffer ──
    const buffer = await workbook.xlsx.writeBuffer();

    const filename = `NCC_Applications_${new Date().toISOString().split('T')[0]}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Excel export error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
