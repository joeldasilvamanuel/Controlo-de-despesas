# Controlo de Despesas

Aplicação web para registar e acompanhar despesas em Kwanzas.

## Funcionalidades
- Adicionar, editar, duplicar e apagar despesas
- Filtrar por mês e categoria
- Ver o total
- Funciona no telemóvel

## Tecnologias
HTML, CSS, JavaScript, Python (Flask) e PostgreSQL

## Como correr

1. Criar a base de dados:

```bash
sudo -u postgres createuser --pwprompt joel
sudo -u postgres createdb --owner=joel despesas
```

2. Preparar o ambiente:

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

3. Arrancar:

```bash
export DB_PASSWORD='a_tua_senha'
python app.py
```

Abrir http://127.0.0.1:5000

## Por fazer
- Gráfico por categoria
- Registo e login