const formulario = document.getElementById("formulario");
const lista = document.getElementById("lista");
const total = document.getElementById("total");
const botaoEditar = document.getElementById("modo-editar");
const botaoGuardar = document.getElementById("guardar");
const botaoCancelar = document.getElementById("cancelar");
const filtroMes = document.getElementById("filtro-mes");
const filtroCategoria = document.getElementById("filtro-categoria");

// Ícones em SVG: traço fino, com a cor do texto
function icone(desenho) {
    return `<svg class="icone" viewBox="0 0 24 24" aria-hidden="true">${desenho}</svg>`;
}

const ICONES = {
    editar: icone('<path d="M4 20l1-4L16 5l3 3L8 19z M14 7l3 3"/>'),
    concluir: icone('<path d="M5 12l5 5 9-10"/>'),
    duplicar: icone('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5H6a2 2 0 0 0-2 2v9"/>'),
    apagar: icone('<path d="M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 11v5 M14 11v5"/>'),
    pontos: icone('<path d="M12 5h.01 M12 12h.01 M12 19h.01" stroke-width="3.5"/>')
};

let modoEdicao = false;   // true = mostra os três pontos
let idEmEdicao = null;    // id da despesa que está no formulário

// Liga ou desliga os três pontos na lista
botaoEditar.addEventListener("click", function () {
    modoEdicao = !modoEdicao;
    botaoEditar.classList.toggle("activo", modoEdicao);
    botaoEditar.setAttribute("aria-pressed", modoEdicao);
    botaoEditar.innerHTML = modoEdicao
        ? ICONES.concluir + "Concluir"
        : ICONES.editar + "Editar";
    limparFormulario();
    carregar();
});

function limparFormulario() {
    idEmEdicao = null;
    formulario.reset();
    botaoGuardar.textContent = "Adicionar";
    botaoCancelar.hidden = true;
}

// Copia a despesa para o formulário
function prepararEdicao(d) {
    idEmEdicao = d.id;
    document.getElementById("descricao").value = d.descricao;
    document.getElementById("valor").value = d.valor;
    document.getElementById("categoria").value = d.categoria;
    botaoGuardar.textContent = "Guardar alteração";
    botaoCancelar.hidden = false;
    formulario.scrollIntoView({ behavior: "smooth" });
}

botaoCancelar.addEventListener("click", limparFormulario);
botaoEditar.innerHTML = ICONES.editar + "Editar";

// ----- Menu dos três pontos -----

function fecharMenus() {
    document.querySelectorAll(".menu").forEach((menu) => (menu.hidden = true));
    document.querySelectorAll(".pontos").forEach((p) => p.setAttribute("aria-expanded", "false"));
}

// clicar fora ou carregar em Esc fecha o menu
document.addEventListener("click", fecharMenus);
document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") fecharMenus();
});

async function duplicar(d) {
    const resposta = await fetch(`/api/despesas/${d.id}/duplicar`, { method: "POST" });
    if (!resposta.ok) alert("Ainda não foi possível duplicar.");
    carregar();
}

async function apagar(d) {
    if (!confirm(`Apagar "${d.descricao}"?`)) return;
    const resposta = await fetch(`/api/despesas/${d.id}`, { method: "DELETE" });
    if (!resposta.ok) alert("Não foi possível apagar.");
    if (idEmEdicao === d.id) limparFormulario();
    carregar();
}

function criarMenu(d) {
    const caixa = document.createElement("div");
    caixa.className = "opcoes";

    const pontos = document.createElement("button");
    pontos.className = "pontos";
    pontos.innerHTML = ICONES.pontos;
    pontos.setAttribute("aria-label", "Opções");
    pontos.setAttribute("aria-expanded", "false");

    const menu = document.createElement("div");
    menu.className = "menu";
    menu.hidden = true;

    // cada opção: texto e função a executar
    const opcoes = [
        ["Editar", ICONES.editar, prepararEdicao],
        ["Duplicar", ICONES.duplicar, duplicar],
        ["Apagar", ICONES.apagar, apagar]
    ];

    opcoes.forEach(function ([nome, desenho, accao]) {
        const botao = document.createElement("button");
        botao.innerHTML = desenho + nome;   // só texto fixo, nunca do utilizador
        if (accao === apagar) botao.className = "perigo";
        botao.addEventListener("click", () => accao(d));
        menu.append(botao);
    });

    pontos.addEventListener("click", function (evento) {
        evento.stopPropagation();   // senão o clique "fora" fechava logo
        const estavaFechado = menu.hidden;
        fecharMenus();
        menu.hidden = !estavaFechado;
        pontos.setAttribute("aria-expanded", estavaFechado);
    });

    caixa.append(pontos, menu);
    return caixa;
}

// Vai buscar as despesas ao Python e desenha a lista
async function carregar() {
    // para os filtros
    const params = new URLSearchParams();   // lista de filtros, começa vazia

    if (filtroMes.value) {                  // se foi escolhido um mês...
        params.set("mes", filtroMes.value); // ...junta-o
    }

    if (filtroCategoria.value) {
        params.set("categoria", filtroCategoria.value);
    }

    const resposta = await fetch("/api/despesas?" + params);
    const despesas = await resposta.json();

    lista.innerHTML = "";
    let soma = 0;

    despesas.forEach(function (d) {
        const item = document.createElement("li");
        const texto = document.createElement("span");
        // textContent evita que texto do utilizador seja lido como HTML
        texto.textContent = `${d.data} · ${d.descricao} (${d.categoria}): ${d.valor.toLocaleString("pt-AO")} Kz`;

        item.append(texto);

        // os três pontos só existem no modo de edição
        if (modoEdicao) item.append(criarMenu(d));

        lista.append(item);
        soma += d.valor;
    });

    total.textContent = soma.toLocaleString("pt-AO");
}

// Enviar o formulário sem recarregar a página
formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const editando = idEmEdicao !== null;
    const url = editando ? `/api/despesas/${idEmEdicao}` : "/api/despesas";

    const resposta = await fetch(url, {
        method: editando ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            descricao: document.getElementById("descricao").value,
            valor: document.getElementById("valor").value,
            categoria: document.getElementById("categoria").value
        })
    });

    if (resposta.ok) {
        limparFormulario();
        carregar();
    } else {
        alert("Não foi possível guardar. Verifica os dados.");
    }
});

carregar();

// Filtros por mes
filtroMes.addEventListener("change", carregar);

// Filtros por categoria
filtroCategoria.addEventListener("change", carregar);