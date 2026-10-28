// Turn whatever the teacher pasted (YouTube/Vimeo page link, embed link, or an
// uploaded file) into something the course player can render.
export type VideoSource = { kind: 'iframe' | 'video'; src: string } | null;

export function toVideoSource(url?: string): VideoSource {
  const u = (url || '').trim();
  if (!u) return null;

  const yt = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: 'iframe', src: `https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1` };

  const vimeo = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeo[1]}` };

  if (/\.(mp4|webm|ogg|ogv|mov|m4v)(\?|#|$)/i.test(u) || u.startsWith('/uploads/')) {
    return { kind: 'video', src: u };
  }
  return { kind: 'iframe', src: u };
}

export const isPdf = (m: { type?: string; fileUrl?: string }) =>
  m.type === 'PDF' || /\.pdf(\?|#|$)/i.test(m.fileUrl || '');

export const isImage = (m: { type?: string; fileUrl?: string }) =>
  m.type === 'IMAGE' || /\.(png|jpe?g|gif|webp)(\?|#|$)/i.test(m.fileUrl || '');
