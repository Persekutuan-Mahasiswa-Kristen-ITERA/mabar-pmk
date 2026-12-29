"""Membuat model 3D Mabar PMK. Jalankan: blender -b -P scripts/3d/buat-model.py

Depan = +Y di Blender, menjadi -Z di Three.js. 1 satuan = 1 meter.
Bahan hanya dipakai untuk warna: `tim` diganti warna tim, dan nama berawalan `muka_` tidak diberi garis tepi.
"""
import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

TUJUAN = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', '3d')
WARNA = {
    'wol': 'FFFDF6', 'krem': 'FBE8CC', 'cokelat': '8A5530', 'cokelat_tua': '5E3719', 'emas': 'F0B23E', 'emas_muda': 'FFD479', 'surai': 'B4561F',
    'kayu': 'B87A43', 'kayu_muda': 'DDA763', 'kayu_tua': '7C4A24', 'atap': 'C8693A', 'gelap': '3A2418', 'logam': 'F4C64E', 'tim': 'C9A227',
    'putih': 'FFFFFF', 'sayap': 'DDE6F2', 'daun': '58A85C', 'laut': '3C9CC0', 'laut_muda': 'C9EEF2', 'unta': 'E0A862', 'unta_tua': 'B97C3E', 'unta_muda': 'F6D7A0', 'abu': 'A7A2B0', 'abu_tua': '6E6878', 'jambul': '3E3444', 'merah_muda': 'F2A9A0',
    'kaktus': '63B870', 'kaktus_tua': '3E8E57', 'merah': 'E2553F', 'bunga': 'FFC93C', 'biji': 'A9693A', 'perak': 'C7CEDA', 'perak_tua': '8C95A8', 'layar': 'C4ECF6', 'malam': '3D4866', 'cangkir': 'FBF5EA', 'kopi': '6E4427', 'pot': 'D07A4A', 'cat': 'EAF3F4',
    'muka_hitam': '2B1712', 'muka_putih': 'FFFFFF', 'muka_iris': 'B5652A', 'muka_iris_biru': '3E8FC4', 'muka_pipi': 'FF9F8A', 'muka_mulut': '8A3326',
}


def linear(h):
    k = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in k]


def bahan(nama):
    m = bpy.data.materials.get(nama)
    if m is None:
        m = bpy.data.materials.new(nama)
        m.use_nodes = True
        simpul = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        simpul.inputs['Base Color'].default_value = (*linear(WARNA[nama]), 1)
    return m


def benda(bm, warna, halus=True, luar=False):
    """`luar`: muka sudah menghadap ke luar. Hitung ulang bisa salah pada bentuk yang sangat pipih."""
    me = bpy.data.meshes.new('m')
    if not luar:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = halus
    me.materials.append(bahan(warna))
    o = bpy.data.objects.new('o', me)
    bpy.context.scene.collection.objects.link(o)
    return o


def bola(pos, r, warna, putar=(0, 0, 0), detail=16):
    r = (r, r, r) if isinstance(r, (int, float)) else r
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=detail, v_segments=max(6, detail * 5 // 8), radius=1)
    rot = Matrix.Rotation(putar[2], 4, 'Z') @ Matrix.Rotation(putar[1], 4, 'Y') @ Matrix.Rotation(putar[0], 4, 'X')
    bm.transform(Matrix.Translation(pos) @ rot @ Matrix.Diagonal((*r, 1)))
    return benda(bm, warna, luar=True)


def tabung(titik, jari, warna, sisi=8):
    """Tabung melalui beberapa titik, dengan jari-jari per titik."""
    titik = [Vector(p) for p in titik]
    bm = bmesh.new()
    cincin = []
    for i, p in enumerate(titik):
        arah = (titik[min(i + 1, len(titik) - 1)] - titik[max(i - 1, 0)]).normalized()
        q = arah.to_track_quat('Z', 'Y')
        r = max(jari[i] if isinstance(jari, (list, tuple)) else jari, 0.002)
        cincin.append([bm.verts.new(p + q @ Vector((math.cos(a) * r, math.sin(a) * r, 0))) for a in (k * math.tau / sisi for k in range(sisi))])
    for a, b in zip(cincin, cincin[1:]):
        for k in range(sisi):
            bm.faces.new((a[k], a[(k + 1) % sisi], b[(k + 1) % sisi], b[k]))
    bm.faces.new(cincin[0])
    bm.faces.new(cincin[-1])
    return benda(bm, warna)


def kotak(pos, ukuran, warna, putar=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    rot = Matrix.Rotation(putar[2], 4, 'Z') @ Matrix.Rotation(putar[1], 4, 'Y') @ Matrix.Rotation(putar[0], 4, 'X')
    bm.transform(Matrix.Translation(pos) @ rot @ Matrix.Diagonal((*ukuran, 1)))
    return benda(bm, warna, halus=False)


def prisma(titik, y0, y1, warna):
    """Bidang di XZ yang ditarik sepanjang Y."""
    bm = bmesh.new()
    a = [bm.verts.new((x, y0, z)) for x, z in titik]
    b = [bm.verts.new((x, y1, z)) for x, z in titik]
    bm.faces.new(a)
    bm.faces.new(b)
    n = len(titik)
    for i in range(n):
        bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    return benda(bm, warna, halus=False)


def terapkan(o, *modifier):
    for jenis, isi in modifier:
        m = o.modifiers.new(jenis, jenis)
        for k, v in isi.items():
            setattr(m, k, v)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    warna = o.data.materials[0]
    o.modifiers.clear()
    o.data = me
    if not me.materials:
        me.materials.append(warna)
    for p in me.polygons:
        p.use_smooth = True
        p.material_index = 0
    return o


def gabung(nama, bagian, pusat=(0, 0, 0)):
    with bpy.context.temp_override(active_object=bagian[0], object=bagian[0], selected_objects=bagian, selected_editable_objects=bagian):
        bpy.ops.object.join()
    o = bagian[0]
    o.name = nama
    o.data.transform(Matrix.Translation(-Vector(pusat)))
    o.location = pusat
    return o


def lebur(bagian, voxel=0.035, ulang=6, sisa=0.35):
    """Menyatukan bentuk-bentuk jadi satu kulit yang mulus, supaya tidak terlihat seperti tumpukan bola."""
    o = gabung('lebur', bagian)
    return terapkan(o, ('REMESH', {'mode': 'VOXEL', 'voxel_size': voxel}), ('SMOOTH', {'factor': 0.6, 'iterations': ulang}), ('DECIMATE', {'ratio': sisa * 0.45}))


def muka(y, z, jarak, iris, besar=1.0, mulut_z=-0.17, mulut_y=0.0, pipi=0.27, pipi_y=-0.05, serong=0.32):
    """Mata besar ala anime: oval gelap, iris di bawah, dua kilau."""
    b = []
    for s in (-1, 1):
        x, t = s * jarak, s * -serong
        b += [
            bola((x, y, z), (0.082 * besar, 0.03, 0.125 * besar), 'muka_hitam', (0, 0, t)),
            bola((x, y + 0.012, z - 0.035 * besar), (0.06 * besar, 0.03, 0.075 * besar), iris, (0, 0, t)),
            bola((x - 0.024 * besar, y + 0.026, z + 0.05 * besar), (0.032 * besar, 0.022, 0.04 * besar), 'muka_putih', (0, 0, t), 10),
            bola((x + 0.03 * besar, y + 0.028, z - 0.06 * besar), (0.015 * besar, 0.018, 0.018 * besar), 'muka_putih', (0, 0, t), 8),
            tabung([(x - 0.09 * besar, y - 0.012, z + 0.09 * besar), (x, y + 0.02, z + 0.135 * besar), (x + 0.09 * besar, y - 0.012, z + 0.09 * besar)], [0.008, 0.02, 0.008], 'muka_hitam', 6),
            bola((s * pipi, y + pipi_y, z - 0.14), (0.06, 0.022, 0.035), 'muka_pipi', (0, 0, s * -0.6), 10),
        ]
    m = z + mulut_z
    b.append(tabung([(-0.055, y + mulut_y, m + 0.012), (-0.028, y + mulut_y + 0.012, m - 0.014), (0, y + mulut_y + 0.014, m + 0.008), (0.028, y + mulut_y + 0.012, m - 0.014), (0.055, y + mulut_y, m + 0.012)], 0.011, 'muka_mulut', 6))
    return b


def syal(z, r):
    lingkar = [(math.cos(a) * r, math.sin(a) * r * 0.92, z) for a in (k * math.tau / 18 for k in range(19))]
    return [tabung(lingkar, 0.075, 'tim', 8), tabung([(-0.14, -r * 0.9, z - 0.02), (-0.2, -r - 0.1, z - 0.2), (-0.16, -r - 0.16, z - 0.42)], [0.05, 0.085, 0.1], 'tim', 6)]


def tangan(s, warna, ujung, pusat):
    x, y, z = pusat
    return gabung('tanganKi' if s < 0 else 'tanganKa', [
        lebur([tabung([pusat, (x + s * 0.12, y + 0.05, z - 0.13), (x + s * 0.15, y + 0.14, z - 0.26)], [0.095, 0.085, 0.075], warna, 10)], 0.03, 4, 0.5),
        bola((x + s * 0.155, y + 0.16, z - 0.3), 0.085, ujung, detail=12),
    ], pusat)


def dombi():
    badan = [
        lebur([bola((0, 0, 0.44), (0.32, 0.3, 0.3), 'wol')] + [
            bola((math.cos(a) * 0.27, math.sin(a) * 0.25, 0.44 + dz), 0.135, 'wol', detail=12)
            for dz, geser in ((-0.13, 0), (0.05, 0.4), (0.2, 0.8)) for a in (geser + k * math.tau / 7 for k in range(7))
        ], 0.03, 3, 0.3),
        bola((0, -0.36, 0.42), 0.12, 'wol', detail=12),
        *[tabung([(s * 0.14, 0.02, 0.26), (s * 0.15, 0.03, 0.08)], [0.085, 0.08], 'cokelat', 10) for s in (-1, 1)],
        *[bola((s * 0.15, 0.07, 0.05), (0.095, 0.13, 0.065), 'cokelat_tua', detail=12) for s in (-1, 1)],
        *syal(0.72, 0.25),
    ]
    gabung('badan', badan)
    kepala = [
        lebur([bola((0, 0.03, 1.08), (0.36, 0.33, 0.34), 'krem', detail=24), bola((0, 0.2, 0.98), (0.2, 0.17, 0.15), 'krem')], 0.03, 6, 0.35),
        lebur([bola((x, y, z), r, 'wol', detail=12) for x, y, z, r in (
            (0, 0.2, 1.4, 0.13), (-0.17, 0.17, 1.37, 0.12), (0.17, 0.17, 1.37, 0.12), (0, 0, 1.45, 0.2), (-0.22, 0, 1.38, 0.17), (0.22, 0, 1.38, 0.17),
            (0, -0.2, 1.33, 0.22), (-0.24, -0.19, 1.24, 0.19), (0.24, -0.19, 1.24, 0.19), (0, -0.28, 1.12, 0.2), (-0.2, -0.25, 1.05, 0.17), (0.2, -0.25, 1.05, 0.17), (0, -0.24, 0.94, 0.14))], 0.03, 3, 0.35),
        *[lebur([bola((s * 0.43, 0.0, 1.1), (0.17, 0.075, 0.095), 'cokelat', (0, s * 0.5, s * -0.2)), bola((s * 0.53, 0.0, 1.0), (0.1, 0.065, 0.1), 'cokelat')], 0.025, 4, 0.5) for s in (-1, 1)],
        bola((0, 0.365, 1.03), (0.04, 0.025, 0.026), 'muka_mulut', detail=10),
        *muka(0.325, 1.12, 0.155, 'muka_iris', mulut_z=-0.17, mulut_y=0.035),
    ]
    gabung('kepala', kepala, (0, 0, 0.8))
    for s in (-1, 1):
        tangan(s, 'wol', 'cokelat', (s * 0.27, 0.04, 0.62))


def leo():
    badan = [
        lebur([bola((0, 0, 0.42), (0.27, 0.24, 0.3), 'emas'), bola((0, 0.02, 0.28), (0.28, 0.25, 0.2), 'emas'), *[tabung([(s * 0.14, 0, 0.3), (s * 0.15, 0.02, 0.07)], [0.11, 0.095], 'emas', 10) for s in (-1, 1)]], 0.03, 5, 0.3),
        bola((0, 0.12, 0.4), (0.19, 0.15, 0.21), 'emas_muda'),
        *[bola((s * 0.15, 0.08, 0.055), (0.1, 0.14, 0.07), 'emas_muda', detail=12) for s in (-1, 1)],
        tabung([(0.05, -0.2, 0.25), (0.16, -0.42, 0.24), (0.3, -0.5, 0.42), (0.3, -0.46, 0.62)], [0.045, 0.04, 0.038, 0.035], 'emas'),
        lebur([bola((0.3, -0.46, 0.68), (0.08, 0.08, 0.11), 'surai'), bola((0.31, -0.46, 0.79), (0.035, 0.035, 0.08), 'surai')], 0.02, 3, 0.5),
        *syal(0.7, 0.25),
    ]
    gabung('badan', badan)
    jambul = []
    # Surai: dua lapis helai runcing yang mengelilingi wajah, dan lapis ketiga menutup belakang kepala.
    for n, r, y0, y1, besar, geser in ((13, 0.3, 0.1, -0.02, 0.17, 0), (12, 0.27, -0.06, -0.22, 0.19, 0.26), (8, 0.14, -0.2, -0.4, 0.2, 0.1)):
        for k in range(n):
            a = geser + k * math.tau / n
            c, s = math.cos(a), math.sin(a)
            panjang = 0.3 if y1 > -0.3 else 0.22
            jambul.append(tabung([(c * r, y0, 1.08 + s * r), (c * (r + panjang * 0.55), (y0 + y1) / 2, 1.08 + s * (r + panjang * 0.55)), (c * (r + panjang), y1, 1.08 + s * (r + panjang) - 0.03)], [besar, besar * 0.72, 0.012], 'surai', 8))
    kepala = [
        lebur([bola((0, -0.05, 1.08), (0.37, 0.27, 0.37), 'surai'), *jambul], 0.026, 2, 0.35),
        lebur([bola((0, 0.08, 1.08), (0.33, 0.29, 0.32), 'emas_muda', detail=24), bola((0, 0.27, 0.99), (0.17, 0.12, 0.11), 'emas_muda')], 0.03, 6, 0.35),
        *[bola((s * 0.075, 0.355, 0.985), (0.085, 0.06, 0.065), 'krem', detail=12) for s in (-1, 1)],
        lebur([bola((0, 0.4, 1.045), (0.055, 0.035, 0.034), 'muka_hitam', detail=12)], 0.012, 2, 0.6),
        *[bola((s * 0.29, 0.03, 1.4), (0.115, 0.07, 0.12), 'emas', (0, s * 0.4, 0), 14) for s in (-1, 1)],
        *[bola((s * 0.285, 0.075, 1.4), (0.065, 0.05, 0.07), 'krem', (0, s * 0.4, 0), 12) for s in (-1, 1)],
        *muka(0.345, 1.13, 0.155, 'muka_iris_biru', mulut_z=-0.2, mulut_y=0.045),
    ]
    gabung('kepala', kepala, (0, 0, 0.78))
    for s in (-1, 1):
        tangan(s, 'emas', 'emas_muda', (s * 0.24, 0.03, 0.6))


def kaki(warna, ujung, x=0.14):
    return [b for s in (-1, 1) for b in (tabung([(s * x, 0.02, 0.28), (s * (x + 0.01), 0.03, 0.07)], [0.1, 0.09], warna, 10), bola((s * (x + 0.01), 0.07, 0.05), (0.095, 0.13, 0.065), ujung, detail=12))]


def pati():
    gabung('badan', [
        lebur([bola((0, 0, 0.42), (0.31, 0.28, 0.32), 'putih'), bola((0, 0.06, 0.55), (0.24, 0.22, 0.24), 'putih')], 0.03, 5, 0.4),
        # Ekor kipas
        *[bola((x, -0.42, 0.34), (0.075, 0.24, 0.035), 'sayap', (0.35, 0, x * 1.6), 12) for x in (-0.13, 0, 0.13)],
        *[b for s in (-1, 1) for b in (tabung([(s * 0.12, 0.02, 0.18), (s * 0.12, 0.03, 0.05)], 0.035, 'emas', 6), *[tabung([(s * 0.12, 0.02, 0.04), (s * 0.12 + d, 0.17, 0.025)], [0.035, 0.022], 'emas', 6) for d in (-0.06, 0, 0.06)])],
        *syal(0.72, 0.25),
    ])
    gabung('kepala', [
        lebur([bola((0, 0.02, 1.08), (0.35, 0.33, 0.34), 'putih', detail=24), *[tabung([(x, -0.05, 1.36), (x * 1.3, -0.12, 1.5), (x * 1.5, -0.24, 1.55)], [0.07, 0.05, 0.012], 'putih') for x in (-0.06, 0.03, 0.1)]], 0.028, 4, 0.5),
        tabung([(0, 0.3, 1.02), (0, 0.42, 1.0), (0, 0.5, 0.95)], [0.075, 0.05, 0.01], 'emas', 10),
        # Ranting zaitun di paruh
        tabung([(-0.02, 0.43, 0.955), (0.14, 0.45, 0.95), (0.27, 0.41, 1.0)], 0.013, 'cokelat', 6),
        *[bola(p, (0.075, 0.018, 0.034), 'daun', (0, a, 0), 10) for p, a in (((0.13, 0.46, 1.0), -0.9), ((0.2, 0.45, 0.915), 0.6), ((0.24, 0.43, 1.05), -1.2), ((0.33, 0.4, 1.02), -0.2))],
        *[b for b in muka(0.325, 1.12, 0.165, 'muka_iris', mulut_z=-0.17) [:-1]],
    ], (0, 0, 0.8))
    for s in (-1, 1):
        x = s * 0.27
        gabung('tanganKi' if s < 0 else 'tanganKa', [
            lebur([bola((x + s * 0.06, 0.02, 0.5), (0.06, 0.16, 0.19), 'sayap', (0, s * -0.35, 0)), *[bola((x + s * 0.13, 0.08 - i * 0.1, 0.33 + i * 0.03), (0.04, 0.06, 0.13), 'sayap', (0.2, s * -0.35, 0), 10) for i in range(3)]], 0.025, 2, 0.6),
        ], (x, 0.02, 0.62))


def iko():
    gabung('badan', [
        lebur([bola((0, 0, 0.42), (0.29, 0.27, 0.32), 'laut')], 0.03, 3, 0.4),
        bola((0, 0.09, 0.4), (0.22, 0.2, 0.25), 'laut_muda'),
        lebur([bola((0, -0.3, 0.3), (0.06, 0.16, 0.08), 'emas'), bola((0, -0.5, 0.47), (0.045, 0.12, 0.2), 'emas', (0.7, 0, 0)), bola((0, -0.5, 0.18), (0.045, 0.12, 0.18), 'emas', (-0.7, 0, 0))], 0.025, 3, 0.6),
        *kaki('laut', 'emas'), *syal(0.7, 0.25),
    ])
    gabung('kepala', [
        lebur([bola((0, 0.02, 1.08), (0.36, 0.35, 0.34), 'laut', detail=24)], 0.03, 2, 0.4),
        bola((0, 0.1, 0.99), (0.31, 0.285, 0.225), 'laut_muda', detail=20),
        # Sirip punggung dan pipi
        lebur([tabung([(0, 0.18, 1.36), (0, 0.02, 1.62), (0, -0.16, 1.6)], [0.05, 0.05, 0.02], 'emas'), tabung([(0, -0.05, 1.36), (0, -0.2, 1.52), (0, -0.33, 1.4)], [0.06, 0.05, 0.02], 'emas'), bola((0, -0.02, 1.42), (0.035, 0.22, 0.1), 'emas')], 0.022, 2, 0.6),
        *[lebur([bola((s * 0.4, -0.04, 1.08), (0.13, 0.035, 0.07), 'emas', (0, s * 0.5, s * -0.5)), bola((s * 0.42, -0.06, 0.98), (0.11, 0.035, 0.06), 'emas', (0, s * -0.1, s * -0.5))], 0.02, 2, 0.6) for s in (-1, 1)],
        *muka(0.345, 1.12, 0.17, 'muka_iris_biru', besar=1.12, mulut_z=-0.19, mulut_y=0.03, pipi=0.26),
    ], (0, 0, 0.8))
    for s in (-1, 1):
        tangan(s, 'laut', 'emas', (s * 0.24, 0.04, 0.6))


def uta():
    gabung('badan', [
        lebur([bola((0, 0, 0.42), (0.28, 0.27, 0.3), 'unta'), bola((0, -0.25, 0.62), (0.2, 0.2, 0.26), 'unta'), bola((0, 0.03, 0.7), (0.14, 0.14, 0.16), 'unta')], 0.03, 5, 0.4),
        bola((0, 0.11, 0.4), (0.19, 0.17, 0.21), 'unta_muda'),
        lebur([bola((x, -0.27, 0.87), 0.075, 'unta_tua', detail=10) for x in (-0.06, 0, 0.06)], 0.025, 2, 0.6),
        tabung([(0, -0.28, 0.3), (0.05, -0.42, 0.2), (0.06, -0.44, 0.08)], [0.03, 0.025, 0.05], 'unta_tua', 8),
        *kaki('unta', 'unta_tua'), *syal(0.76, 0.22),
    ])
    gabung('kepala', [
        lebur([bola((0, 0.0, 1.14), (0.31, 0.31, 0.32), 'unta', detail=24), bola((0, 0.24, 1.0), (0.21, 0.21, 0.16), 'unta')], 0.03, 6, 0.4),
        bola((0, 0.31, 0.97), (0.185, 0.155, 0.12), 'unta_muda', detail=18),
        *[bola((s * 0.06, 0.462, 1.01), (0.018, 0.012, 0.024), 'muka_mulut', (0, s * 0.5, 0), 8) for s in (-1, 1)],
        lebur([bola((x, y, z), r, 'unta_tua', detail=12) for x, y, z, r in ((0, 0.12, 1.46, 0.11), (-0.1, 0.05, 1.45, 0.1), (0.1, 0.05, 1.45, 0.1), (0, -0.05, 1.48, 0.12), (0, -0.17, 1.42, 0.1))], 0.026, 2, 0.5),
        *[lebur([bola((s * 0.31, -0.05, 1.36), (0.06, 0.05, 0.13), 'unta', (0, s * 0.75, 0))], 0.022, 2, 0.6) for s in (-1, 1)],
        *muka(0.285, 1.19, 0.165, 'muka_iris', mulut_z=-0.265, mulut_y=0.165, pipi=0.25),
    ], (0, 0, 0.8))
    for s in (-1, 1):
        tangan(s, 'unta', 'unta_tua', (s * 0.24, 0.03, 0.6))


def kedo():
    gabung('badan', [
        lebur([bola((0, 0, 0.42), (0.28, 0.26, 0.31), 'abu')], 0.03, 3, 0.4),
        bola((0, 0.1, 0.4), (0.19, 0.17, 0.22), 'krem'),
        tabung([(0, -0.24, 0.3), (0.08, -0.42, 0.26), (0.1, -0.5, 0.12)], [0.035, 0.03, 0.025], 'abu', 8), bola((0.1, -0.51, 0.08), (0.06, 0.06, 0.1), 'jambul', detail=10),
        *kaki('abu', 'abu_tua'), *syal(0.7, 0.25),
    ])
    gabung('kepala', [
        lebur([bola((0, 0.0, 1.1), (0.33, 0.32, 0.33), 'abu', detail=24), bola((0, 0.2, 0.97), (0.22, 0.2, 0.17), 'abu')], 0.03, 6, 0.4),
        bola((0, 0.265, 0.945), (0.2, 0.165, 0.135), 'krem', detail=18),
        *[bola((s * 0.065, 0.425, 0.985), (0.02, 0.014, 0.026), 'muka_mulut', (0, s * 0.4, 0), 8) for s in (-1, 1)],
        *[b for s in (-1, 1) for b in (
            lebur([tabung([(s * 0.17, -0.04, 1.34), (s * 0.27, -0.05, 1.58), (s * 0.31, -0.08, 1.84)], [0.075, 0.105, 0.03], 'abu', 12)], 0.026, 3, 0.55),
            tabung([(s * 0.2, 0.035, 1.42), (s * 0.27, 0.045, 1.58), (s * 0.3, -0.03, 1.76)], [0.03, 0.05, 0.012], 'merah_muda', 8))],
        lebur([tabung([(x, 0.22, 1.34), (x * 1.4, 0.1, 1.5), (x * 1.2, -0.06, 1.52)], [0.05, 0.06, 0.015], 'jambul') for x in (-0.07, 0, 0.07)] + [bola((0, y, z), (0.055, 0.1, 0.1), 'jambul', detail=10) for y, z in ((-0.1, 1.42), (-0.22, 1.34), (-0.3, 1.2), (-0.31, 1.06))], 0.026, 2, 0.5),
        *muka(0.315, 1.16, 0.165, 'muka_iris', mulut_z=-0.27, mulut_y=0.105, pipi=0.26),
    ], (0, 0, 0.8))
    for s in (-1, 1):
        tangan(s, 'abu', 'abu_tua', (s * 0.24, 0.03, 0.6))


def papan_bulat(pos, ukuran, warna, sudut=0.06, putar=(0, 0, 0)):
    return terapkan(kotak(pos, ukuran, warna, putar), ('BEVEL', {'width': sudut, 'segments': 3}))


def badan_kecil(warna, ujung, *tambahan):
    gabung('badan', [lebur([bola((0, 0, 0.42), (0.26, 0.24, 0.3), warna)], 0.03, 2, 0.4), *kaki(warna, ujung), *syal(0.7, 0.24), *tambahan])


def sepasang(warna, ujung):
    for s in (-1, 1):
        tangan(s, warna, ujung, (s * 0.23, 0.03, 0.6))


DATAR = {'pipi_y': 0.0, 'serong': 0.0}


def tusi():
    """Kaktus di dalam pot."""
    gabung('badan', [
        tabung([(0, 0, 0.12), (0, 0, 0.5)], [0.2, 0.3], 'pot', 18), tabung([(0, 0, 0.46), (0, 0, 0.6)], 0.335, 'pot', 18),
        *kaki('kaktus', 'kaktus_tua'), *syal(0.7, 0.24),
    ])
    gabung('kepala', [
        lebur([bola((0, 0, 1.1), (0.34, 0.32, 0.42), 'kaktus', detail=24),
               *[tabung([(s * 0.28, 0, 1.08), (s * 0.5, 0, 1.1), (s * 0.52, 0, 1.36 + s * 0.05)], [0.09, 0.1, 0.08], 'kaktus', 10) for s in (-1, 1)]], 0.03, 3, 0.45),
        # Rusuk di punggung dan duri
        *[tabung([(math.sin(a) * 0.345, -math.cos(a) * 0.325, 0.85), (math.sin(a) * 0.36, -math.cos(a) * 0.34, 1.12), (math.sin(a) * 0.23, -math.cos(a) * 0.21, 1.42)], 0.02, 'kaktus_tua', 6) for a in (-1.1, -0.55, 0, 0.55, 1.1)],
        *[tabung([(x, y, z), (x * 1.25, y * 1.25, z + 0.03)], [0.016, 0.003], 'krem', 5) for x, y, z in ((-0.3, 0.13, 1.28), (0.3, 0.13, 1.28), (-0.26, 0.2, 0.86), (0.26, 0.2, 0.86), (0.55, 0.06, 1.25), (-0.55, 0.06, 1.2))],
        *[bola((math.cos(k * 1.257) * 0.09, math.sin(k * 1.257) * 0.09, 1.54), (0.075, 0.075, 0.045), 'merah_muda', detail=10) for k in range(5)], bola((0, 0, 1.57), 0.05, 'bunga', detail=10),
        *muka(0.315, 1.14, 0.155, 'muka_iris', pipi=0.25),
    ], (0, 0, 0.8))
    sepasang('kaktus', 'kaktus_tua')


def jami():
    """Jamur bertopi merah."""
    badan_kecil('krem', 'wol')
    gabung('kepala', [
        lebur([bola((0, 0, 1.04), (0.33, 0.31, 0.3), 'krem', detail=24)], 0.03, 2, 0.4),
        lebur([bola((0, 0, 1.36), (0.55, 0.53, 0.33), 'merah', detail=28), bola((0, 0, 1.24), (0.53, 0.51, 0.13), 'merah', detail=24)], 0.035, 5, 0.45),
        *[bola((0.55 * math.cos(b) * math.sin(a) * 0.97, 0.53 * math.cos(b) * math.cos(a) * 0.97, 1.36 + 0.33 * math.sin(b) * 0.97), (r, r, r * 0.55), 'wol', (-(math.pi / 2 - b), 0, -a), 12)
          for a, b, r in ((0, 0.75, 0.12), (1.1, 0.35, 0.1), (-1.15, 0.5, 0.11), (2.2, 0.7, 0.12), (-2.3, 0.3, 0.1), (3.1, 0.35, 0.11), (0.5, 0.1, 0.06), (-0.5, 0.12, 0.07))],
        *muka(0.3, 1.03, 0.15, 'muka_iris', besar=0.92, pipi=0.25),
    ], (0, 0, 0.8))
    sepasang('krem', 'wol')


def suri():
    """Bunga matahari."""
    badan_kecil('kaktus', 'kaktus_tua', *[bola((s * 0.27, -0.12, 0.42), (0.18, 0.03, 0.09), 'kaktus_tua', (0, s * -0.5, s * 0.5), 12) for s in (-1, 1)])
    gabung('kepala', [
        *[bola((math.sin(a) * r, y, 1.14 + math.cos(a) * r), (0.115, 0.04, 0.2), w, (0, a, 0), 12)
          for r, y, w, geser in ((0.4, -0.02, 'bunga', 0), (0.36, -0.1, 'emas', 0.24)) for a in (k * math.tau / 13 + geser for k in range(13))],
        lebur([bola((0, 0, 1.14), (0.33, 0.2, 0.33), 'biji', detail=24)], 0.03, 2, 0.45),
        bola((0, 0.06, 1.13), (0.285, 0.165, 0.285), 'emas_muda', detail=22),
        *muka(0.215, 1.17, 0.14, 'muka_iris', besar=0.9, pipi=0.215, pipi_y=-0.045, serong=0.2),
    ], (0, 0, 0.8))
    sepasang('kaktus', 'kaktus_tua')


def lapi():
    """Laptop yang terbuka: layarnya jadi muka."""
    badan_kecil('perak', 'perak_tua')
    gabung('kepala', [
        papan_bulat((0, 0, 1.18), (0.98, 0.1, 0.7), 'perak'), papan_bulat((0, 0.045, 1.18), (0.87, 0.04, 0.59), 'layar', 0.03),
        papan_bulat((0, 0.27, 0.8), (0.98, 0.5, 0.07), 'perak', 0.03),
        *[kotak((-0.33 + i * 0.132, 0.17 + j * 0.1, 0.842), (0.1, 0.07, 0.02), 'malam') for i in range(6) for j in range(2)], kotak((0, 0.42, 0.838), (0.28, 0.12, 0.015), 'perak_tua'),
        # Lambang hati di punggung layar
        bola((-0.05, -0.055, 1.21), (0.065, 0.02, 0.065), 'tim', detail=12), bola((0.05, -0.055, 1.21), (0.065, 0.02, 0.065), 'tim', detail=12), kotak((0, -0.055, 1.17), (0.105, 0.03, 0.105), 'tim', (0, math.pi / 4, 0)),
        *muka(0.075, 1.22, 0.2, 'muka_iris_biru', pipi=0.33, **DATAR),
    ], (0, 0, 0.8))
    sepasang('perak', 'perak_tua')


def hapi():
    """HP yang berdiri tegak."""
    badan_kecil('malam', 'perak_tua')
    gabung('kepala', [
        papan_bulat((0, 0, 1.24), (0.66, 0.14, 0.94), 'malam', 0.065), papan_bulat((0, 0.058, 1.25), (0.57, 0.05, 0.8), 'layar', 0.03),
        kotak((0, 0.088, 1.6), (0.16, 0.01, 0.03), 'malam'), tabung([(0.33, 0, 1.3), (0.33, 0, 1.44)], 0.022, 'perak', 6),
        papan_bulat((-0.17, -0.075, 1.52), (0.2, 0.04, 0.26), 'perak_tua', 0.03), *[bola((-0.17, -0.1, z), (0.055, 0.025, 0.055), 'layar', detail=12) for z in (1.46, 1.58)],
        *muka(0.095, 1.28, 0.145, 'muka_iris_biru', besar=0.95, pipi=0.22, **DATAR),
        *[kotak((x, 0.09, 0.93), (0.07, 0.01, 0.07), w) for x, w in ((-0.15, 'kaktus'), (0, 'bunga'), (0.15, 'merah'))],
    ], (0, 0, 0.8))
    sepasang('malam', 'perak_tua')


def kopi():
    """Cangkir kopi yang masih mengepul."""
    badan_kecil('cangkir', 'kopi')
    gabung('kepala', [
        tabung([(0, 0, 0.78), (0, 0, 0.84), (0, 0, 1.4)], [0.26, 0.31, 0.36], 'cangkir', 26), tabung([(0, 0, 1.38), (0, 0, 1.44)], 0.385, 'cangkir', 26), tabung([(0, 0, 1.43), (0, 0, 1.452)], 0.33, 'kopi', 24),
        tabung([(0.33, -0.02, 1.3), (0.5, -0.04, 1.32), (0.58, -0.05, 1.15), (0.5, -0.04, 0.97), (0.31, -0.02, 0.96)], 0.05, 'cangkir', 10),
        *[tabung([(x, 0, 1.52), (x + 0.05, 0, 1.6), (x - 0.03, 0, 1.69), (x + 0.02, 0, 1.79)], [0.02, 0.035, 0.03, 0.004], 'wol', 8) for x in (-0.12, 0.08)],
        *[tabung([(math.cos(a) * 0.318, math.sin(a) * 0.318, 0.9) for a in (math.pi * 1.05 + k * math.pi * 0.9 / 12 for k in range(13))], 0.03, 'tim', 6)],
        *muka(0.335, 1.16, 0.155, 'muka_iris', pipi=0.255),
    ], (0, 0, 0.8))
    sepasang('cangkir', 'kopi')


def prisma_yz(titik, warna):
    o = prisma([(-y, z) for y, z in titik], -0.03, 0.03, warna)
    o.data.transform(Matrix.Rotation(-math.pi / 2, 4, 'Z'))
    return o


def rumah(b):
    """Rumah di haluan, rendah supaya jalan di depan tetap terlihat."""
    b.append(kotak((0, 2.25, 0.85), (1.7, 1.15, 0.95), 'kayu_muda'))
    b.append(prisma([(-1.08, 1.24), (0, 1.88), (1.08, 1.24), (1.02, 1.12), (0, 1.72), (-1.02, 1.12)], 1.5, 3.0, 'atap'))
    b.append(prisma([(-0.85, 1.28), (0, 1.76), (0.85, 1.28)], 1.69, 2.81, 'kayu_muda'))
    b.append(tabung([(0, 1.46, 1.87), (0, 3.04, 1.87)], 0.06, 'kayu_tua'))
    b.append(kotak((0, 1.67, 0.78), (0.52, 0.04, 0.72), 'gelap'))
    for s in (-1, 1):
        b.append(kotak((s * 0.31, 1.65, 0.8), (0.07, 0.06, 0.82), 'kayu_tua'))
        b.append(kotak((s * 0.86, 2.25, 0.95), (0.05, 0.42, 0.36), 'gelap'))
    b.append(kotak((0, 1.65, 1.2), (0.72, 0.06, 0.08), 'kayu_tua'))


def layar():
    bahtera('layar')


def rakit():
    bahtera('rakit')


def bahtera(jenis='bahtera'):
    N, Y0, Y1 = 22, -3.7, 4.1

    def bentuk(t):
        ujung = max(0.0, (t - 0.45) / 0.55)
        lebar = 1.62 * (0.8 + 0.2 * math.sin(min(t / 0.45, 1) * math.pi / 2)) * (1 - ujung ** 2.4 * 0.94)
        atas = 0.95 + 0.6 * max(0.0, (t - 0.55) / 0.45) ** 2 * 1.5 + 0.45 * max(0.0, (0.3 - t) / 0.3) ** 2
        lunas = -0.55 + 1.0 * ujung ** 3 + 0.25 * max(0.0, (0.2 - t) / 0.2)
        return Y0 + (Y1 - Y0) * t, lebar, atas, lunas

    def titik(t, u):
        """u: 0 di bibir, 1 di lunas."""
        y, lebar, atas, lunas = bentuk(t)
        a = u * math.pi / 2
        return lebar * math.cos(a) ** 0.62 * (1 + 0.05 * math.sin(a * 2)), y, atas - (atas - lunas) * math.sin(a) ** 0.95

    def kulit(u0, u1, warna, tebal=0.0):
        bm = bmesh.new()
        for s in (-1, 1):
            baris = []
            for i in range(N + 1):
                (xa, y, za), (xb, _, zb) = titik(i / N, u0), titik(i / N, u1)
                baris.append((bm.verts.new((s * (xa + tebal), y, za)), bm.verts.new((s * (xb + tebal), y, zb))))
            for (a, b), (c, d) in zip(baris, baris[1:]):
                bm.faces.new((a, b, d, c))
        bm.normal_update()
        for f in bm.faces:
            if f.normal.x * f.calc_center_median().x < 0:
                f.normal_flip()
        me = bpy.data.meshes.new('m')
        bm.to_mesh(me)
        bm.free()
        for p in me.polygons:
            p.use_smooth = True
        me.materials.append(bahan(warna))
        o = bpy.data.objects.new('o', me)
        bpy.context.scene.collection.objects.link(o)
        return o

    papan = [(0, 0.13, 'kayu_muda'), (0.13, 0.3, 'tim'), (0.3, 0.46, 'kayu'), (0.46, 0.62, 'kayu_muda'), (0.62, 0.8, 'kayu'), (0.8, 1, 'kayu_tua')]
    if jenis == 'layar':
        papan = [(0, 0.13, 'kayu_tua'), (0.13, 0.46, 'cat'), (0.46, 0.62, 'tim'), (0.62, 1, 'laut')]
    b = [kulit(u0, u1, w, 0.03 if w == 'tim' else 0) for u0, u1, w in papan]
    # Sambungan papan, supaya lambungnya tidak polos.
    for u in (0.13, 0.3, 0.46, 0.62, 0.8):
        for s in (-1, 1):
            b.append(tabung([(s * (titik(i / N, u)[0] + 0.02), *titik(i / N, u)[1:]) for i in range(N + 1)], 0.022, 'kayu_tua', 5))
    for s in (-1, 1):
        b.append(tabung([(s * titik(i / N, 0)[0], titik(i / N, 0)[1], titik(i / N, 0)[2] + 0.03) for i in range(N + 1)], 0.085, 'kayu_tua', 8))
    # Buritan
    _, lebar, atas, lunas = bentuk(0)
    tepi = [(s * titik(0, k / 8)[0], titik(0, k / 8)[2]) for s, r in ((1, range(9)), (-1, range(7, -1, -1))) for k in r]
    b.append(prisma(tepi, Y0 - 0.05, Y0 + 0.04, 'kayu'))
    b.append(tabung([(x, Y0 - 0.03, z) for x, z in tepi], 0.07, 'kayu_tua', 6))
    b.append(tabung([(-lebar, Y0, atas + 0.03), (0, Y0 - 0.06, atas + 0.16), (lebar, Y0, atas + 0.03)], 0.1, 'kayu_tua', 8))
    for z in (0.12, 0.5, 0.88):
        b.append(kotak((0, Y0 - 0.06, z), (lebar * (1.5 if z < 0.4 else 1.85), 0.03, 0.04), 'kayu_tua'))
    if jenis == 'rakit':
        for o in b:
            bpy.data.objects.remove(o)
        b = []
        for i in range(7):
            x = -1.5 + i * 0.5
            y = 0.18 * ((i * 3) % 4)
            b.append(tabung([(x, -3.75 + y * 0.5, 0.05), (x, 3.7 - abs(x) * 0.45 + y, 0.05)], 0.27, 'kayu' if i % 2 else 'kayu_muda', 12))
            b.append(tabung([(x, -3.8 + y * 0.5, 0.05), (x, -3.74 + y * 0.5, 0.05)], 0.2, 'krem', 12))
        for y in (-2.9, -0.2, 2.5):
            b.append(tabung([(-1.85, y, 0.36), (1.85, y, 0.36)], 0.1, 'kayu_tua', 8))
            for i in range(7):
                b.append(tabung([(-1.5 + i * 0.5, y - 0.13, 0.34), (-1.5 + i * 0.5, y + 0.13, 0.34)], 0.07, 'krem', 6))
        for s in (-1, 1):
            b.append(tabung([(s * 1.6, -2.9, 0.4), (s * 1.6, -2.9, 1.0), (s * 1.6, 2.2, 1.0), (s * 1.6, 2.2, 0.4)], 0.055, 'tim', 7))
    # Lambang matahari
    b.append(bola((0, Y0 - 0.08, 0.72), (0.34, 0.06, 0.34), 'tim', detail=20))
    b.append(bola((0, Y0 - 0.12, 0.72), (0.18, 0.06, 0.18), 'logam', detail=16))
    for k in range(8):
        a = k * math.tau / 8
        b.append(tabung([(math.cos(a) * 0.23, Y0 - 0.13, 0.72 + math.sin(a) * 0.23), (math.cos(a) * 0.32, Y0 - 0.12, 0.72 + math.sin(a) * 0.32)], [0.035, 0.012], 'logam', 5))
    # Geladak dan panggung nakhoda
    for i in range(9 if jenis != 'rakit' else 0):
        t0, t1 = 0.02 + i * 0.1, 0.02 + (i + 1) * 0.1 - 0.008
        (y0, l0, *_), (y1, l1, *_) = bentuk(t0), bentuk(t1)
        bm = bmesh.new()
        v = [bm.verts.new((x, y, z)) for x, y in ((-l0 * 0.95, y0), (l0 * 0.95, y0), (l1 * 0.95, y1), (-l1 * 0.95, y1)) for z in (0.3, 0.38)]
        bmesh.ops.convex_hull(bm, input=v)
        b.append(benda(bm, 'kayu_muda' if i % 2 else 'kayu', halus=False))
    b.append(kotak((0, -3.0, 0.62), (2.3, 1.2, 0.5), 'kayu'))
    b.append(kotak((0, -3.0, 0.9), (2.45, 1.32, 0.09), 'kayu_muda'))
    for y in (-1.75, -0.75, 0.25, 1.25):
        b.append(kotak((0, y, 0.62), (2.7, 0.34, 0.09), 'kayu_tua'))
    if jenis == 'bahtera':
        rumah(b)
    elif jenis == 'layar':
        # Layar searah haluan, jadi dari kamera belakang jalan di depan tetap terlihat.
        b.append(tabung([(0, 1.9, 0.4), (0, 1.9, 5.3)], [0.1, 0.06], 'kayu_tua', 8))
        b.append(tabung([(0, 1.95, 1.75), (0, -0.5, 1.95)], 0.05, 'kayu_tua', 7))
        b.append(prisma_yz([(1.78, 5.0), (1.78, 2.0), (-0.35, 2.12), (0.35, 3.2)], 'tim'))
        b.append(prisma_yz([(2.02, 4.7), (2.02, 1.9), (3.9, 1.85)], 'cat'))
    else:
        b.append(tabung([(-0.55, 2.4, 0.4), (-0.55, 2.4, 0.75), (-0.55, 2.4, 1.15)], [0.33, 0.42, 0.33], 'kayu', 14))
        for z in (0.55, 0.98):
            b.append(tabung([(-0.55, 2.4, z), (-0.55, 2.4, z + 0.07)], 0.41, 'logam', 14))
        b.append(papan_bulat((0.55, 2.35, 0.72), (0.8, 0.75, 0.68), 'kayu_muda', 0.05))
        b.append(kotak((0.55, 2.35, 0.72), (0.16, 0.79, 0.72), 'tim'))
    # Haluan
    if jenis != 'rakit':
        b.append(tabung([(0, 3.7, 0.4), (0, 4.12, 1.2), (0, 4.2, 2.1), (0, 4.0, 2.45)], [0.12, 0.14, 0.11, 0.06], 'kayu_tua', 8))
        b.append(bola((0, 3.98, 2.5), 0.13, 'logam', detail=14))
    # Tiang
    if jenis == 'layar':
        b.append(bola((0, 1.9, 5.55), 0.1, 'logam', detail=12))
    else:
        b.append(tabung([(0, 3.15, 0.4), (0, 3.15, 3.9)], [0.075, 0.05], 'kayu_tua', 8))
        b.append(bola((0, 3.15, 3.95), 0.1, 'logam', detail=12))
    gabung('lambung', b)

    bm = bmesh.new()
    kisi = [[bm.verts.new((0.06 + i * 0.19, 0.05 * math.sin(i * 1.1), 0.42 * (1 - i / 8 * 0.55) * j)) for j in (-1, 0, 1)] for i in range(8)]
    for a, c in zip(kisi, kisi[1:]):
        for j in (0, 1):
            bm.faces.new((a[j], c[j], c[j + 1], a[j + 1]))
    bendera = terapkan(benda(bm, 'tim'), ('SOLIDIFY', {'thickness': 0.03}))
    gabung('bendera', [bendera]).location = (0, 1.9, 5.05) if jenis == 'layar' else (0, 3.15, 3.42)

    gabung('kemudi', [
        tabung([(0, 0.75, 0.62), (0, -1.5, -0.9)], [0.045, 0.055], 'kayu_tua', 8),
        kotak((0, -1.72, -1.05), (0.07, 0.75, 0.42), 'kayu', (0.594, 0, 0)),
    ]).location = (0.75, Y0 - 0.02, 1.15)
    # Dayung menjulur ke +X dari porosnya di bibir lambung.
    gabung('dayung', [
        tabung([(-0.75, 0, 0.2), (1.6, 0, -0.62)], 0.04, 'kayu_muda', 7),
        lebur([bola((1.95, 0, -0.75), (0.42, 0.05, 0.16), 'tim', (0, 0.34, 0))], 0.03, 1, 0.5),
    ])


for nama, buat in (('dombi', dombi), ('leo', leo), ('pati', pati), ('iko', iko), ('uta', uta), ('kedo', kedo), ('tusi', tusi), ('jami', jami), ('suri', suri), ('lapi', lapi), ('hapi', hapi), ('kopi', kopi), ('bahtera', bahtera), ('layar', layar), ('rakit', rakit)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    buat()
    segitiga = sum(len(p.vertices) - 2 for o in bpy.data.objects for p in o.data.polygons)
    os.makedirs(TUJUAN, exist_ok=True)
    tujuan = os.path.join(TUJUAN, f'{nama}.glb')
    bpy.ops.export_scene.gltf(filepath=tujuan, export_format='GLB', export_yup=True, export_apply=True, export_texcoords=False, export_animations=False)
    print(f'MODEL {nama}: {segitiga} segitiga, {os.path.getsize(tujuan) // 1024} KB')
