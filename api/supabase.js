const PROJETO_ID = "lyhfpivwoxfhchztxzxw";
const SUPABASE_URL = "https://" + PROJETO_ID + ".supabase.co";
const SUPABASE_KEY = "sb_publishable_yykCoKqJMjryXU8df45Oag_Ojfr14cQ";

export default async function handler(req, res) {
  const { acao, nome, id } = req.query;

  try {
    if (acao === "produtos" && req.method === "GET") {
      const r = await fetch(SUPABASE_URL + "/rest/v1/produtos?select=*&order=id.desc", {
        headers: { "apikey": SUPABASE_KEY }
      });
      const dados = await r.text();
      res.setHeader("Content-Type", "application/json");
      return res.status(r.status).send(dados);
    }

    if (acao === "foto" && nome) {
      const r = await fetch(SUPABASE_URL + "/storage/v1/object/public/jalecos/" + nome, {
        headers: { "apikey": SUPABASE_KEY }
      });
      const buf = Buffer.from(await r.arrayBuffer());
      res.setHeader("Content-Type", "image/jpeg");
      return res.status(r.status).send(buf);
    }

    if (acao === "upload" && nome && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const r = await fetch(SUPABASE_URL + "/storage/v1/object/jalecos/" + nome, {
        method: "POST",
        headers: { "apikey": SUPABASE_KEY, "Content-Type": "image/jpeg" },
        body: Buffer.concat(chunks)
      });
      return res.status(r.status).send(await r.text());
    }

    if (acao === "produtos" && req.method === "POST") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const r = await fetch(SUPABASE_URL + "/rest/v1/produtos", {
        method: "POST",
        headers: {
          "apikey": SUPABASE_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: Buffer.concat(chunks)
      });
      return res.status(r.status).send(await r.text());
    }

    if (acao === "editar" && id && req.method === "PATCH") {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const r = await fetch(SUPABASE_URL + "/rest/v1/produtos?id=eq." + id, {
        method: "PATCH",
        headers: {
          "apikey": SUPABASE_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal"
        },
        body: Buffer.concat(chunks)
      });
      return res.status(r.status).send(await r.text());
    }

    if (acao === "excluir" && id && req.method === "DELETE") {
      const r = await fetch(SUPABASE_URL + "/rest/v1/produtos?id=eq." + id, {
        method: "DELETE",
        headers: { "apikey": SUPABASE_KEY }
      });
      return res.status(r.status).send(await r.text());
    }

    return res.status(400).json({ erro: "Ação inválida" });
  } catch (e) {
    return res.status(500).json({ erro: e.message });
  }
}
