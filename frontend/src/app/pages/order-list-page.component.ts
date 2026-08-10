import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterLink } from '@angular/router';

import { Order } from '../models/order';
import { OrdersService } from '../services/orders.service';

@Component({
  selector: 'app-order-list-page',
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './order-list-page.component.html',
  styleUrl: './order-list-page.component.scss'
})
export class OrderListPageComponent {
  private readonly ordersService = inject(OrdersService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly orders = signal<Order[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly deliveringOrderId = signal<number | null>(null);

  constructor() {
    this.loadOrders();
  }

  protected trackByOrderId(_: number, order: Order) {
    return order.id;
  }

  protected statusLabel(status: Order['status']) {
    switch (status) {
      case 'em_entrega':
        return 'In Delivery';
      case 'entregue':
        return 'Delivered';
      default:
        return 'Pendente';
    }
  }

  protected startDelivery(orderId: number) {
    this.deliveringOrderId.set(orderId);
    this.ordersService
      .startDelivery(orderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.updateOrder(order);
          void this.router.navigate(['/pedidos', order.id]);
        },
        error: () => {
          this.errorMessage.set('Não foi possível iniciar a entrega agora.');
          this.deliveringOrderId.set(null);
        }
      });
  }

  private loadOrders() {
    this.ordersService
      .getOrders()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (orders) => {
          this.orders.set(orders);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Não foi possível carregar os pedidos.');
          this.isLoading.set(false);
        }
      });
  }

  private updateOrder(updatedOrder: Order) {
    this.orders.update((orders) =>
      orders.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
    );
  }
}
