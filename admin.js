const SUPABASE_URL = "https://supabase.co";
const SUPABASE_KEY = "sb_publishable_yykCoKqJMjryXU8df45Oag_Ojfr14cQ";
let produtosAdmin = [];

function ehLocalhost() {
    return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
}

window.onload = carregarListaAdmin;

function resolverFotoUrl(urlOriginal) {
    if (!urlOriginal) return "";
    if (ehLocalhost()) {
        const nomeArquivo = urlOriginal.split("/").pop();
        return `/api/foto/${nomeArquivo}`;
    }
    return urlOriginal;
}

function recortarImagem3x4(arquivo) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = function(e) {
            const img = new Image();
            img.onload = function() {
                const canvas = document.createElement("canvas");
                canvas.width = 600;
                canvas.height = 800;
                const ctx = canvas.getContext("2d");

                const propAlvo = 600 / 800;
                const propImg = img.width / img.height;
                let sw, sh, sx, sy;

                if (propImg > propAlvo) {
                    sh = img.height;
                    sw = img.height * propAlvo;
                    sx = (img.width - sw) / 2;
                    sy = 0;
                } else {
                    sw = img.width;
                    sh = img.width / propAlvo;
                    sx = 0;
                    sy = (img.height - sh) / 2;
                }

                ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 600, 800);
                canvas.toBlob(blob => resolve(blob), "image/jpeg", 0.85);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        leitor.onerror = reject;
        leitor.readAsDataURL(arquivo);
    });
}

async function enviarEmLote() {
    const input = document.getElementById("fotosLote");
    const arquivos = Array.from(input.files);
    if (arquivos.length === 0) {
        alert("Selecione pelo menos uma foto!");
        return;
    }

    const btn = document.getElementById("btnLote");
    const status = document.getElementById("statusLote");
    const categoriaInicial = document.getElementById("categoriaPadrao").value;
    const precoInicial = parseFloat(document.getElementById("precoPadrao").value) || 0;
    const textoTamanhos = document.getElementById("tamanhosPadrao").value.trim() || "PP, P, M, G, GG";
    const listaTamanhos = textoTamanhos.split(",").map(t => t.trim()).filter(t => t !== "");

    btn.disabled = true;

    for (let i = 0; i < arquivos.length; i++) {
        const arq = arquivos[i];
        status.innerText = `Processando e enviando ${i + 1} de ${arquivos.length}: ${arq.name}...`;

        try {
            const blob = await recortarImagem3x4(arq);
            const nomeArquivo = `jaleco_${Date.now()}_${i}.jpg`;

            let upResp;
            if (ehLocalhost()) {
                upResp = await fetch(`/api/upload/${nomeArquivo}`, {
                    method: "POST",
                    headers: { "Content-Type": "image/jpeg" },
                    body: blob
                });
            } else {
                upResp = await fetch(`${SUPABASE_URL}/storage/v1/object/jalecos/${nomeArquivo}`, {
                    method: "POST",
                    headers: { "apikey": SUPABASE_KEY, "Content-Type": "image/jpeg" },
                    body: blob
                });
            }

            if (!upResp.ok) throw new Error(await upResp.text());

            const nomeLimpo = arq.name.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ");
            const dados = {
                nome: "Jaleco " + nomeLimpo.charAt(0).toUpperCase() + nomeLimpo.slice(1),
                categoria: categoriaInicial,
                preco: precoInicial,
                tamanhos: listaTamanhos,
                foto: `${SUPABASE_URL}/storage/v1/object/public/jalecos/${nomeArquivo}`
            };

            let dbResp;
            if (ehLocalhost()) {
                dbResp = await fetch("/api/produtos", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(dados)
                });
            } else {
                dbResp = await fetch(`${SUPABASE_URL}/rest/v1/produtos`, {
                    method: "POST",
                    headers: {
                        "apikey": SUPABASE_KEY,
                        "Content-Type": "application/json",
                        "Prefer": "return=minimal"
                    },
                    body: JSON.stringify(dados)
                });
            }

            if (!dbResp.ok) throw new Error(await dbResp.text());
        } catch (erro) {
            alert(`Erro na foto ${arq.name}: ${erro.message}`);
            break;
        }
    }

    status.innerText = "Envio concluído com sucesso!";
    input.value = "";
    btn.disabled = false;
    carregarListaAdmin();
}

async function carregarListaAdmin() {
    const lista = document.getElementById("listaAdmin");
    try {
        let resp;
        if (ehLocalhost()) {
            resp = await fetch("/api/produtos");
        } else {
            resp = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=*&order=id.desc`, {
                headers: { "apikey": SUPABASE_KEY }
            });
        }
        produtosAdmin = await resp.json();
        lista.innerHTML = "";

        if (!produtosAdmin || produtosAdmin.length === 0) {
            lista.innerHTML = "<p style='font-size:0.85rem; color:#64748b;'>Nenhum produto cadastrado.</p>";
            return;
        }

        produtosAdmin.forEach(item => {
            const tamTexto = Array.isArray(item.tamanhos) ? item.tamanhos.join(", ") : (item.tamanhos || "");
            const fotoFinal = resolverFotoUrl(item.foto);
            lista.innerHTML += `
                <div class="item-admin">
                    <img src="${fotoFinal}">
                    <div style="flex-grow:1; font-size:0.85rem;">
                        <strong>${item.nome}</strong> <span style="font-size:0.75rem; color:#64748b;">(${item.categoria || "Geral"})</span><br>
                        <span style="color:#1565c0; font-weight:700;">R$ ${Number(item.preco).toFixed(2)}</span> | ${tamTexto}
                    </div>
                    <div class="acoes-item">
                        <button type="button" class="btn-editar" onclick="editarItem('${item.id}')">Editar</button>
                        <button type="button" class="btn-excluir" onclick="excluirItem('${item.id}')">Excluir</button>
                    </div>
                </div>
            `;
        });
    } catch (erro) {
        lista.innerHTML = "<p style='color:red;'>Erro ao carregar lista.</p>";
    }
}

async function editarItem(id) {
    const item = produtosAdmin.find(p => String(p.id) === String(id));
    if (!item) {
        alert("Produto não encontrado na lista.");
        return;
    }

    const novoNome = prompt("Nome do modelo:", item.nome);
    if (novoNome === null) return;

    const novaCat = prompt("Categoria (Femininos, Hospitalar, Aventais ou Uniformes):", item.categoria || "Femininos");
    if (novaCat === null) return;

    const novoPreco = prompt("Novo preço (ex: 159.90):", item.preco);
    if (novoPreco === null) return;

    const tamAtual = Array.isArray(item.tamanhos) ? item.tamanhos.join(", ") : (item.tamanhos || "PP, P, M, G, GG");
    const novosTamanhos = prompt("Tamanhos disponíveis (separados por vírgula):", tamAtual);
    if (novosTamanhos === null) return;

    const listaTamanhos = novosTamanhos.split(",").map(t => t.trim()).filter(t => t !== "");
    const payload = JSON.stringify({
        nome: novoNome.trim(),
        categoria: novaCat.trim(),
        preco: parseFloat(novoPreco.replace(",", ".")) || 0,
        tamanhos: listaTamanhos
    });

    try {
        let resp;
        if (ehLocalhost()) {
            resp = await fetch(`/api/produtos/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: payload
            });
        } else {
            resp = await fetch(`${SUPABASE_URL}/rest/v1/produtos?id=eq.${id}`, {
                method: "PATCH",
                headers: {
                    "apikey": SUPABASE_KEY,
                    "Content-Type": "application/json",
                    "Prefer": "return=minimal"
                },
                body: payload
            });
        }

        if (!resp.ok) {
            alert("Erro ao editar no banco: " + await resp.text());
            return;
        }
        await carregarListaAdmin();
    } catch (erro) {
        alert("Erro ao atualizar: " + erro.message);
    }
}

async function excluirItem(id) {
    if (!confirm("Excluir este jaleco?")) return;
    try {
        let resp;
        if (ehLocalhost()) {
            resp = await fetch(`/api/produtos/${id}`, { method: "DELETE" });
        } else {
            resp = await fetch(`${SUPABASE_URL}/rest/v1/produtos?id=eq.${id}`, {
                method: "DELETE",
                headers: { "apikey": SUPABASE_KEY }
            });
        }

        if (!resp.ok) {
            alert("Erro ao excluir no banco: " + await resp.text());
            return;
        }
        await carregarListaAdmin();
    } catch (erro) {
        alert("Erro ao excluir: " + erro.message);
    }
}
