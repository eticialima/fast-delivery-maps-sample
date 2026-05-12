import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { environment } from '../../environments/environment';
import { Order } from '../models/order';

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getOrders() {
    return this.http.get<Order[]>(`${this.apiUrl}/pedidos`);
  }

  getOrder(orderId: number) {
    return this.http.get<Order>(`${this.apiUrl}/pedidos/${orderId}`);
  }

  startDelivery(orderId: number) {
    return this.http.patch<Order>(`${this.apiUrl}/pedidos/${orderId}/entregar`, {});
  }
}
