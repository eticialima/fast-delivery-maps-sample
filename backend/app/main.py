from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

from .database import create_db_and_tables, engine, get_session
from .models import (
    Cliente,
    ClienteRead,
    Estabelecimento,
    EstabelecimentoRead,
    Pedido,
    PedidoCreate,
    PedidoRead,
    PedidoStatus,
)


def serialize_pedido(pedido: Pedido, session: Session) -> PedidoRead:
    estabelecimento = session.get(Estabelecimento, pedido.estabelecimento_id)
    cliente = session.get(Cliente, pedido.cliente_id)

    if estabelecimento is None or cliente is None:
        raise HTTPException(status_code=500, detail="Pedido com relacionamento inconsistente.")

    return PedidoRead(
        id=pedido.id,
        descricao=pedido.descricao,
        status=pedido.status,
        estabelecimento=EstabelecimentoRead.model_validate(estabelecimento),
        cliente=ClienteRead.model_validate(cliente),
    )


def seed_data() -> None:
    with Session(engine) as session:
        pedido_existente = session.exec(select(Pedido)).first()
        establishment_data = {
            "nome": "Estabelecimento X",
            "endereco": "Rua Amadeu Amaral 140, São Carlos - SP",
            "lat": -22.0305625,
            "lng": -47.8873885,
        }
        client_data = {
            "nome": "Cliente Y",
            "endereco": "R. Alberto Lanzoni, 656 - Parque Santa Felicia Jardim, São Carlos - SP, 13562-390",
            "lat": -22.002966,
            "lng": -47.9143747,
        }

        if pedido_existente:
            estabelecimento = session.get(Estabelecimento, pedido_existente.estabelecimento_id)
            cliente = session.get(Cliente, pedido_existente.cliente_id)

            if estabelecimento is not None:
                estabelecimento.nome = establishment_data["nome"]
                estabelecimento.endereco = establishment_data["endereco"]
                estabelecimento.lat = establishment_data["lat"]
                estabelecimento.lng = establishment_data["lng"]
                session.add(estabelecimento)

            if cliente is not None:
                cliente.nome = client_data["nome"]
                cliente.endereco = client_data["endereco"]
                cliente.lat = client_data["lat"]
                cliente.lng = client_data["lng"]
                session.add(cliente)

            session.commit()
            return

        estabelecimento = Estabelecimento(**establishment_data)
        cliente = Cliente(**client_data)
        session.add(estabelecimento)
        session.add(cliente)
        session.commit()
        session.refresh(estabelecimento)
        session.refresh(cliente)

        pedido = Pedido(
            descricao="Pedido X - Pizza Calabresa + Refrigerante",
            status=PedidoStatus.PENDENTE,
            estabelecimento_id=estabelecimento.id,
            cliente_id=cliente.id,
        )
        session.add(pedido)
        session.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    create_db_and_tables()
    seed_data()
    yield


app = FastAPI(
    title="Fast Delivery API",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4200", "http://127.0.0.1:4200"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def healthcheck():
    return {"status": "ok"}


@app.get("/pedidos", response_model=list[PedidoRead])
def listar_pedidos(session: Session = Depends(get_session)):
    pedidos = session.exec(select(Pedido).order_by(Pedido.id)).all()
    return [serialize_pedido(pedido, session) for pedido in pedidos]


@app.get("/pedidos/{pedido_id}", response_model=PedidoRead)
def obter_pedido(pedido_id: int, session: Session = Depends(get_session)):
    pedido = session.get(Pedido, pedido_id)
    if pedido is None:
        raise HTTPException(status_code=404, detail="Pedido não encontrado.")
    return serialize_pedido(pedido, session)


@app.post("/pedidos", response_model=PedidoRead, status_code=status.HTTP_201_CREATED)
def criar_pedido(payload: PedidoCreate, session: Session = Depends(get_session)):
    estabelecimento = Estabelecimento.model_validate(payload.estabelecimento)
    cliente = Cliente.model_validate(payload.cliente)

    session.add(estabelecimento)
    session.add(cliente)
    session.commit()
    session.refresh(estabelecimento)
    session.refresh(cliente)

    pedido = Pedido(
        descricao=payload.descricao,
        status=PedidoStatus.PENDENTE,
        estabelecimento_id=estabelecimento.id,
        cliente_id=cliente.id,
    )
    session.add(pedido)
    session.commit()
    session.refresh(pedido)

    return serialize_pedido(pedido, session)


@app.patch("/pedidos/{pedido_id}/entregar", response_model=PedidoRead)
def iniciar_entrega(pedido_id: int, session: Session = Depends(get_session)):
    pedido = session.get(Pedido, pedido_id)
    if pedido is None:
        raise HTTPException(status_code=404, detail="Pedido não encontrado.")

    pedido.status = PedidoStatus.EM_ENTREGA
    session.add(pedido)
    session.commit()
    session.refresh(pedido)
    return serialize_pedido(pedido, session)
