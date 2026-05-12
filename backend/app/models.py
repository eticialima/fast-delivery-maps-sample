from enum import Enum
from typing import Optional

from sqlmodel import Field, SQLModel


class PedidoStatus(str, Enum):
    PENDENTE = "pendente"
    EM_ENTREGA = "em_entrega"
    ENTREGUE = "entregue"


class EstabelecimentoBase(SQLModel):
    nome: str
    endereco: str
    lat: float
    lng: float


class Estabelecimento(EstabelecimentoBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)


class ClienteBase(SQLModel):
    nome: str
    endereco: str
    lat: float
    lng: float


class Cliente(ClienteBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)


class PedidoBase(SQLModel):
    descricao: str
    status: PedidoStatus = Field(default=PedidoStatus.PENDENTE)
    estabelecimento_id: int = Field(foreign_key="estabelecimento.id")
    cliente_id: int = Field(foreign_key="cliente.id")


class Pedido(PedidoBase, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)


class EstabelecimentoCreate(EstabelecimentoBase):
    pass


class ClienteCreate(ClienteBase):
    pass


class PedidoCreate(SQLModel):
    descricao: str
    estabelecimento: EstabelecimentoCreate
    cliente: ClienteCreate


class EstabelecimentoRead(EstabelecimentoBase):
    id: int


class ClienteRead(ClienteBase):
    id: int


class PedidoRead(SQLModel):
    id: int
    descricao: str
    status: PedidoStatus
    estabelecimento: EstabelecimentoRead
    cliente: ClienteRead
