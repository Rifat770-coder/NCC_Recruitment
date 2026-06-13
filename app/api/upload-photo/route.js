import { NextResponse } from 'next/server';
import { ID } from 'node-appwrite';

const ENDPOINT    = process.env.APPWRITE_ENDPOINT;
const PROJECT_ID  = process.env.APPWRITE_PROJECT_ID;
const BUCKET_ID   = process.env.APPWRITE_STORAGE_BUCKET_ID;
const API_KEY     = process.env.APPWRITE_API_KEY;

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get('photo');

    if (!file) {
      return NextResponse.json({ error: 'No photo provided' }, { status: 400 });
    }

    // Validate type
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowed.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type. Only JPG, PNG, GIF, WEBP allowed.' }, { status: 400 });
    }

    // Validate size (max 5 MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large. Max 5MB.' }, { status: 400 });
    }

    const fileId = ID.unique();

    // Build multipart body manually — node-appwrite v14 has no InputFile
    const uploadForm = new FormData();
    uploadForm.append('fileId', fileId);
    uploadForm.append('file', file, file.name || `photo_${fileId}.jpg`);

    const uploadRes = await fetch(
      `${ENDPOINT}/storage/buckets/${BUCKET_ID}/files`,
      {
        method: 'POST',
        headers: {
          'X-Appwrite-Project': PROJECT_ID,
          'X-Appwrite-Key':     API_KEY,
        },
        body: uploadForm,
      }
    );

    if (!uploadRes.ok) {
      const err = await uploadRes.text();
      console.error('Appwrite storage error:', err);
      return NextResponse.json({ error: 'Storage upload failed: ' + err }, { status: uploadRes.status });
    }

    const uploaded = await uploadRes.json();
    console.log('✅ Photo uploaded to Appwrite Storage:', uploaded.$id);

    const viewUrl = `${ENDPOINT}/storage/buckets/${BUCKET_ID}/files/${uploaded.$id}/view?project=${PROJECT_ID}`;

    return NextResponse.json({ success: true, fileId: uploaded.$id, viewUrl }, { status: 201 });

  } catch (error) {
    console.error('Photo upload error:', error);
    return NextResponse.json({ error: error.message || 'Failed to upload photo' }, { status: 500 });
  }
}
