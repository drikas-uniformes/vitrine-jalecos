const SUPABASE_URL = "https://supabase.co";
const SUPABASE_KEY = "sb_publishable_yykCoKqJMjryXU8df45Oag_Ojfr14cQ";
const WHATSAPP = "5547999384009";
const SENHA = "drika2026";

let listaProdutos = [];
let categoriaAtual = "";

function ehLocalhost() {
    return window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
}

window.onload = function() {
    configurarBotoesGeraisWhatsApp();
    carregarVitrine();
};

function montarUrlWhatsApp(mensagem) {
    const url = new URL("https://whatsapp.com");
    url.searchParams.set("phone", WHATSAPP);
    url.searchParams.set("text", mensagem);
    return url.toString();
}

function configurarBotoesGeraisWhatsApp() {
    const linkGeral = montarUrlWhatsApp("Olá! Vim pelo catálogo da Drika's Uniformes e gostaria de fazer um pedido.");
    const btnTopo = document.getElementById("btnZapTopo");
    const btnFlutuante = document.getElementById("btnZapFlutuante");
    const btnRodape = document.getElementById("btnZapRodape");

    if (btnTopo) btnTopo.href = linkGeral;
    if (btnFlutuante) btnFlutuante.href = linkGeral;
    if (btnRodape) btnRodape.href = linkGeral;
}

function resolverFotoUrl(urlOriginal) {
    if (!urlOriginal) return "";
    if (ehLocalhost()) {
        const nomeArquivo = urlOriginal.split("/").pop();
        return `/api/foto/${nomeArquivo}`;
    }
    return urlOriginal;
}

async function carregarVitrine() {
    const vitrine = document.getElementById("vitrine");
    vitrine.innerHTML = "<p style='color:#1565c0; font-weight:bold;'>Carregando catálogo...</p>";

    try {
        let resp;
        if (ehLocalhost()) {
            resp = await fetch("/api/produtos");
        } else {
            resp = await fetch(`${SUPABASE_URL}/rest/v1/produtos?select=*&order=id.desc`, {
                headers: { "apikey": SUPABASE_KEY }
            });
        }

        if (!resp.ok) {
            const detalhe = await resp.text();
            vitrine.innerHTML = `<p style='color:red;'>Aviso do banco (${resp.status}): ${detalhe}</p>`;
            return;
        }
        listaProdutos = await resp.json();
        mostrarProdutos(listaProdutos);
    } catch (erro) {
        vitrine.innerHTML = `<p style='color:red;'>Erro: ${erro.message}</p>`;
    }
}

function mostrarProdutos(lista) {
    const vitrine = document.getElementById("vitrine");
    const contador = document.getElementById("contador");
    vitrine.innerHTML = "";
    contador.innerText = `${lista ? lista.length : 0} itens`;

    if (!lista || lista.length === 0) {
        vitrine.innerHTML = `
            <div class="vazio-box">
                <h3>Nenhum modelo encontrado nesta categoria</h3>
                <p>Use a Área do Lojista para cadastrar ou mudar a categoria de um produto.</p>
                <button class="btn-cadastrar-agora" onclick="abrirPainel()">Gerenciar Jalecos</button>
            </div>
        `;
        return;
    }

    lista.forEach(item => {
        const preco = Number(item.preco || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        const tamTexto = Array.isArray(item.tamanhos) ? item.tamanhos.join(", ") : (item.tamanhos || "Sob consulta");
        const linkWhats = montarUrlWhatsApp(`Olá! Gostei do modelo *${item.nome}* (${preco}) do catálogo Drika's Uniformes e gostaria de fazer o pedido.`);
        const fotoFinal = resolverFotoUrl(item.foto);
        const catSelo = item.categoria || "Drika's";

        const card = document.createElement("div");
        card.className = "card";
        card.innerHTML = `
            <div class="foto-moldura" onclick="abrirZoom('${fotoFinal}', '${item.nome.replace(/'/g, "\\'")}', '${preco}')">
                <span class="selo-3d">${catSelo}</span>
                <span class="zoom-3d">&#128269;</span>
                <div class="brilho-espelho"></div>
                <img src="${fotoFinal}" alt="${item.nome}" loading="lazy">
            </div>
            <div class="foto-espelho-base">
                <img src="${fotoFinal}" alt="">
            </div>
            <div class="card-info">
                <div>
                    <div class="card-titulo">${item.nome}</div>
                    <div class="card-tam">Tamanhos: ${tamTexto}</div>
                </div>
                <div>
                    <div class="card-preco">${preco}</div>
                    <a href="${linkWhats}" target="_blank" class="btn-whats">Pedir no WhatsApp</a>
                </div>
            </div>
        `;

        ativarEfeito3D(card);
        vitrine.appendChild(card);
    });
}

function ativarEfeito3D(card) {
    const aplicarInclinacao = (clientX, clientY) => {
        const rect = card.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        const centroX = rect.width / 2;
        const centroY = rect.height / 2;

        const rotX = ((y - centroY) / centroY) * -6;
        const rotY = ((x - centroX) / centroX) * 6;

        card.style.transform = `rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) translateY(-3px)`;
        card.style.setProperty("--mx", `${((x / rect.width) * 100).toFixed(0)}%`);
        card.style.setProperty("--my", `${((y / rect.height) * 100).toFixed(0)}%`);
    };

    const resetar = () => {
        card.style.transform = "rotateX(0deg) rotateY(0deg) translateY(0px)";
    };

    card.addEventListener("mousemove", e => aplicarInclinacao(e.clientX, e.clientY));
    card.addEventListener("mouseleave", resetar);
    card.addEventListener("touchmove", e => {
        if (e.touches.length > 0) aplicarInclinacao(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    card.addEventListener("touchend", resetar);
}

function abrirZoom(fotoUrl, nome, preco) {
    document.getElementById("zoomImg").src = fotoUrl;
    document.getElementById("zoomTitulo").innerText = nome;
    document.getElementById("zoomPreco").innerText = preco;
    document.getElementById("zoomZap").href = montarUrlWhatsApp(`Olá! Gostei do modelo *${nome}* (${preco}) do catálogo Drika's Uniformes e gostaria de fazer o pedido.`);
    document.getElementById("lightboxZoom").classList.add("ativo");
}

function fecharZoom() {
    document.getElementById("lightboxZoom").classList.remove("ativo");
}

function filtrarCategoria(botao, categoria) {
    document.querySelectorAll(".cat").forEach(b => b.classList.remove("active"));
    botao.classList.add("active");
    categoriaAtual = categoria.toLowerCase();
    filtrar();
}

function filtrar() {
    const termo = document.getElementById("busca").value.toLowerCase().trim();
    const filtrados = listaProdutos.filter(p => {
        const tamTexto = Array.isArray(p.tamanhos) ? p.tamanhos.join(" ") : (p.tamanhos || "");
        const textoGeral = `${p.nome || ""} ${p.categoria || ""} ${tamTexto}`.toLowerCase();
        const catItem = (p.categoria || "").toLowerCase();

        const bateBusca = textoGeral.includes(termo);
        const bateCat = categoriaAtual === "" || catItem.includes(categoriaAtual);
        return bateBusca && bateCat;
    });
    mostrarProdutos(filtrados);
}

function abrirPainel() {
    const digitada = prompt("Digite a senha da Área do Lojista:");
    if (digitada === SENHA) {
        window.location.href = "admin.html";
    } else if (digitada !== null) {
        alert("Senha incorreta!");
    }
}
