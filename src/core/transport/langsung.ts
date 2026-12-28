/**
 * Jalur langsung HP ke laptop (WebRTC) untuk pesan yang sering, seperti joystick.
 * Supabase hanya mengantar satu tawaran dan satu jawaban di awal.
 */

/** Hanya membantu tiap perangkat mengenali alamatnya; isi permainan tidak lewat server ini. */
const SERVER_ALAMAT: RTCIceServer[] = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
/** Pencarian alamat bisa lama kalau UDP diblokir; yang sudah ketemu dipakai saja. */
const TUNGGU_ALAMAT = 2_000;

/** Pesan yang hilang tidak dikirim ulang: posisi joystick berikutnya sudah lebih baru. */
const OPSI_KANAL: RTCDataChannelInit = { ordered: false, maxRetransmits: 0 };

async function sdpLengkap(pc: RTCPeerConnection): Promise<string> {
  if (pc.iceGatheringState !== 'complete') {
    await new Promise<void>((selesai) => {
      const batas = setTimeout(selesai, TUNGGU_ALAMAT);
      pc.addEventListener('icegatheringstatechange', () => {
        if (pc.iceGatheringState !== 'complete') return;
        clearTimeout(batas);
        selesai();
      });
    });
  }
  return pc.localDescription?.sdp ?? '';
}

/** Sisi HP. */
export async function buatTawaran() {
  const pc = new RTCPeerConnection({ iceServers: SERVER_ALAMAT });
  const kanal = pc.createDataChannel('gerak', OPSI_KANAL);
  await pc.setLocalDescription(await pc.createOffer());
  const sdp = await sdpLengkap(pc);
  return { pc, kanal, sdp, terimaJawaban: (jawaban: string) => pc.setRemoteDescription({ type: 'answer', sdp: jawaban }) };
}

/** Sisi laptop. `saatKanal` dipanggil setelah HP benar-benar tersambung. */
export async function jawabTawaran(tawaran: string, saatKanal: (kanal: RTCDataChannel) => void) {
  const pc = new RTCPeerConnection({ iceServers: SERVER_ALAMAT });
  try {
    pc.ondatachannel = (e) => saatKanal(e.channel);
    await pc.setRemoteDescription({ type: 'offer', sdp: tawaran });
    await pc.setLocalDescription(await pc.createAnswer());
    return { pc, sdp: await sdpLengkap(pc) };
  } catch (e) {
    pc.close();
    throw e;
  }
}
