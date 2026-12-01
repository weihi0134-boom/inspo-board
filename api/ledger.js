import { getArray, setArray, readJson, getQueryId } from './_store.js';

const LEDGER_KEY = 'inspo:ledger';

function todayKey() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const entries = await getArray(LEDGER_KEY);
      res.status(200).json({ entries });
      return;
    }

    if (req.method === 'POST') {
      const body = await readJson(req);
      const amount = Math.round(Number(body.amount) * 100) / 100;
      if (!Number.isFinite(amount) || amount <= 0) {
        res.status(400).json({ error: '金額要填大於 0 的數字' });
        return;
      }
      const dateStr = String(body.date || '');
      const entry = {
        id: 'l_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        type: body.type === 'in' ? 'in' : 'out',
        amount,
        cat: String(body.cat || '其他').slice(0, 20),
        note: String(body.note || '').slice(0, 200),
        date: /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr : todayKey(),
        createdAt: Date.now(),
      };
      const entries = await getArray(LEDGER_KEY);
      entries.unshift(entry);
      await setArray(LEDGER_KEY, entries.slice(0, 3000));
      res.status(200).json({ entry });
      return;
    }

    if (req.method === 'DELETE') {
      const id = getQueryId(req);
      let entries = await getArray(LEDGER_KEY);
      entries = entries.filter((x) => x.id !== id);
      await setArray(LEDGER_KEY, entries);
      res.status(200).json({ ok: true });
      return;
    }

    res.status(405).json({ error: 'method not allowed' });
  } catch (e) {
    res.status(500).json({ error: String((e && e.message) || e) });
  }
}
