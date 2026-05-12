# Fast Delivery Sample

Projeto simples com `Angular + FastAPI` para listar pedidos e abrir a rota do ponto A
(estabelecimento) ate o ponto B (cliente) com `OpenStreetMap + Leaflet`.

## Estrutura

- `frontend/`: app Angular
- `backend/`: API FastAPI com SQLite

## Como rodar o backend

Instale as dependencias:

```bash
python3 -m pip install --break-system-packages -r backend/requirements.txt
```

Suba a API:

```bash
python3 -m uvicorn backend.app.main:app --reload --port 8000
```

## Como rodar o frontend

Entre na pasta do frontend e suba o Angular:

```bash
cd frontend
npm install
npm start
```

O frontend espera a API em `http://localhost:8000`.

## Mapa e rota

O frontend usa:

- `Leaflet` para o mapa
- `OpenStreetMap` como mapa base
- `OSRM` para calcular a rota

Nao precisa configurar chave de API para essa versao.

## Endpoints

- `GET /health`
- `GET /pedidos`
- `GET /pedidos/{id}`
- `POST /pedidos`
- `PATCH /pedidos/{id}/entregar`

## Dados iniciais

Ao iniciar, a API cria um pedido de exemplo com:

- estabelecimento em `Praça da Sé, São Paulo - SP`
- cliente em `Avenida Paulista, 1578, São Paulo - SP`
# fast-delivery-sample
