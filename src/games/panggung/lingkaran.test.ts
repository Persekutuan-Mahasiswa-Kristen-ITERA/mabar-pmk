import { expect, it } from 'vitest';
import { jarakDuduk, susunLingkaran } from './lingkaran';

it('semua dapat kursi, tidak berdempetan, dan tidak menduduki api', () => {
  for (let n = 1; n <= 30; n++) {
    const { kursi, a } = susunLingkaran(n);
    expect(kursi).toHaveLength(n);
    expect(a).toBeLessThan(12);
    kursi.forEach((p, i) => {
      expect(Math.hypot(p.x, p.z), `${n}:${i}`).toBeGreaterThan(1.4);
      for (const q of kursi.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z), `${n}:${i}`).toBeGreaterThan(jarakDuduk(n) * 0.85);
    });
  }
});
