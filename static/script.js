const formulario = document.getElementById("formulario");
const lista = document.getElementById("lista");
const total = document.getElementById("total");

// Vai buscar as despesas ao Python e desenha a lista
async function carregar() {
    const resposta = await fetch("/api/despesas");
    const despesas = await resposta.json();

    lista.innerHTML = "";
    let soma = 0;

    despesas.forEach(function (d) {
        const item = document.createElement("li");
        const texto = document.createElement("span");
        // textContent evita que texto do utilizador seja lido como HTML
        texto.textContent = `${d.data} · ${d.descricao} (${d.categoria}): ${d.valor.toLocaleString("pt-AO")} Kz`;

        const botao = document.createElement("button");
        botao.textContent = "Apagar";
        botao.addEventListener("click", async function () {
            await fetch(`/api/despesas/${d.id}`, { method: "DELETE" });
            carregar();
        });

        item.append(texto, botao);
        lista.append(item);
        soma += d.valor;
    });

    total.textContent = soma.toLocaleString("pt-AO");
}

// Enviar o formulário sem recarregar a página
formulario.addEventListener("submit", async function (evento) {
    evento.preventDefault();

    const resposta = await fetch("/api/despesas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            descricao: document.getElementById("descricao").value,
            valor: document.getElementById("valor").value,
            categoria: document.getElementById("categoria").value
        })
    });

    if (resposta.ok) {
        formulario.reset();
        carregar();
    } else {
        alert("Não foi possível guardar. Verifica os dados.");
    }
});

carregar();