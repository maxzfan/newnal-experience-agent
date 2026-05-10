import { writeFile } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get('file') as File | null;

  if (!file || file.size === 0) {
    return Response.json({ error: 'No file provided' }, { status: 400 });
  }

  const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
  const allowed = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'heic'];
  if (!allowed.includes(ext)) {
    return Response.json({ error: 'Unsupported file type' }, { status: 400 });
  }

  const filename = `${randomUUID()}.${ext}`;
  const bytes = await file.arrayBuffer();
  await writeFile(
    join(process.cwd(), 'public', 'uploads', filename),
    Buffer.from(bytes)
  );

  return Response.json({ url: `/uploads/${filename}` });
}
