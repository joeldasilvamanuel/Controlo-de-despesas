import os
from datetime import date
from decimal import Decimal, InvalidOperation

import psycopg
from psycopg.rows import dict_row
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)


# Abre uma ligação ao PostgreSQL
def ligar():
    return psycopg.connect(
        host="localhost",
        dbname="despesas",
        user="joel",
        password=os.environ["DB_PASSWORD"],
        row_factory=dict_row,   # cada linha vem como dicionário
    )


# Cria a tabela, se ainda não existir
def criar_tabela():
    with ligar() as bd:
        bd.execute("""
            CREATE TABLE IF NOT EXISTS despesas (
                id        INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
                descricao TEXT NOT NULL,
                valor     NUMERIC(12,2) NOT NULL,
                categoria TEXT NOT NULL,
                data      DATE NOT NULL DEFAULT CURRENT_DATE
            )
        """)

# pagina inicial
@app.route("/")
def inicio():
    return render_template("index.html")

# tela de login
@app.route("/login")
def login():
    return render_template("login.html")

# tela de registo
@app.route("/registo")
def registo():
    return render_template("registo.html")


# Listar
@app.get("/api/despesas")
def listar():
    mes = request.args.get("mes")
    categoria = request.args.get("categoria")

    condicoes = []
    valores = []

    if mes:
        condicoes.append("to_char(data, 'YYYY-MM') = %s")
        valores.append(mes)

    if categoria:
        condicoes.append("categoria = %s")
        valores.append(categoria)

    sql = "SELECT * FROM despesas"
    if condicoes:
        sql += " WHERE " + " AND ".join(condicoes)
    sql += " ORDER BY id DESC"

    with ligar() as bd:
        linhas = bd.execute(sql, valores).fetchall()

    for linha in linhas:
        linha["valor"] = float(linha["valor"])
        linha["data"] = linha["data"].strftime("%d/%m/%Y")
    return jsonify(linhas)


# Adicionar
@app.post("/api/despesas")
def adicionar():
    dados = request.get_json(silent=True) or {}
    descricao = str(dados.get("descricao", "")).strip()
    categoria = str(dados.get("categoria", "")).strip()
    try:
        valor = Decimal(str(dados.get("valor", "")))
    except InvalidOperation:
        valor = Decimal(0)

    # nunca confiar só na validação do navegador
    if not descricao or not categoria or not valor.is_finite() or not 0 < valor < 10**9:
        return jsonify(erro="Dados inválidos"), 400

    with ligar() as bd:
        bd.execute(
            "INSERT INTO despesas (descricao, valor, categoria, data) VALUES (%s, %s, %s, %s)",
            (descricao, valor, categoria, date.today()),
        )
    return jsonify(ok=True), 201


# Apagar
@app.delete("/api/despesas/<int:id>")
def apagar(id):
    with ligar() as bd:
        bd.execute("DELETE FROM despesas WHERE id = %s", (id,))
    return "", 204

# Editar
@app.put("/api/despesas/<int:id>")
def editar(id):
    dados = request.get_json(silent=True) or {}

    descricao = str(dados.get("descricao", "")).strip()
    categoria = str(dados.get("categoria", "")).strip()
    try:
        valor = Decimal(str(dados.get("valor", "")))
    except InvalidOperation:
        valor = Decimal(0)

    # nunca confiar só na validação do navegador
    if not descricao or not categoria or not valor.is_finite() or not 0 < valor < 10**9:
        return jsonify(erro="Dados inválidos"), 400

    with ligar() as bd:
        resultado = bd.execute(
            "UPDATE despesas SET descricao = %s, valor = %s, categoria = %s WHERE id = %s",
            (descricao, valor, categoria, id))

    if resultado.rowcount == 0:
        return jsonify(erro="Despesa não encontrada"), 404

    return "", 204

# Duplicar
@app.post("/api/despesas/<int:id>/duplicar")
def duplicar(id):
    with ligar() as bd:
        nova = bd.execute(
            """
            INSERT INTO despesas (descricao, valor, categoria, data)
            SELECT descricao, valor, categoria, %s
            FROM despesas
            WHERE id = %s
            RETURNING id, descricao, valor, categoria, data
            """,
            (date.today(), id),
        ).fetchone()

    if not nova:
        return jsonify(erro="Despesa não encontrada"), 404

    nova["valor"] = float(nova["valor"])
    nova["data"] = nova["data"].strftime("%d/%m/%Y")
    return jsonify(nova), 201

if __name__ == "__main__":
    criar_tabela()
    app.run(debug=True)