export default async function handler(req, res) {
  const path = req.query.path || "";
  const projetoId = "lyhfpivwoxfhchztxzxw";
  const urlDestino = "https://" + projetoId + ".supabase.co/" + path;

  const opcoes = {
    method: req.method,
    headers: {
      "apikey": req.headers["apikey"] || "sb_publishable_yykCoKqJMjryXU8df45Oag_Ojfr14cQ",
      "Content-Type": req.headers["content-type"] || "application/json",
      "Prefer": req.headers["prefer"] || ""
    }
  };

  if (req.method !== "GET" && req.method !== "HEAD") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    opcoes.body = Buffer.concat(chunks);
  }

  const resposta = await fetch(urlDestino, opcoes);
  const buffer = Buffer.from(await resposta.arrayBuffer());
  res.status(resposta.status);
  res.setHeader("Content-Type", resposta.headers.get("content-type") || "application/json");
  res.send(buffer);
}
