export interface Place {
  id: number;
  nome: string;
  endereco: string;
  lat: number;
  lng: number;
}

export type OrderStatus = 'pendente' | 'em_entrega' | 'entregue';

export interface Order {
  id: number;
  descricao: string;
  status: OrderStatus;
  estabelecimento: Place;
  cliente: Place;
}
