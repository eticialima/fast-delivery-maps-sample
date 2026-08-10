import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  ElementRef,
  OnDestroy,
  ViewChild,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  divIcon,
  latLngBounds,
  map,
  marker,
  polyline,
  tileLayer,
  type DivIcon,
  type Map,
  type Marker,
  type Polyline
} from 'leaflet';

import { Order } from '../models/order';
import { OrdersService } from '../services/orders.service';
import { RoutingService, type RoutePoint, type RouteResponse } from '../services/routing.service';

@Component({
  selector: 'app-order-map-page',
  imports: [
    CommonModule,
    RouterLink,
    MatButtonModule,
    MatCardModule,
    MatChipsModule,
    MatDividerModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './order-map-page.component.html',
  styleUrl: './order-map-page.component.scss'
})
export class OrderMapPageComponent implements OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ordersService = inject(OrdersService);
  private readonly routingService = inject(RoutingService);

  private mapHost?: ElementRef<HTMLDivElement>;

  @ViewChild('mapHost')
  private set mapHostRef(value: ElementRef<HTMLDivElement> | undefined) {
    this.mapHost = value;
    if (value) {
      queueMicrotask(() => this.tryInitializeMap());
    }
  }

  private mapInstance?: Map;
  private routeLine?: Polyline;
  private originMarker?: Marker;
  private destinationMarker?: Marker;

  protected readonly order = signal<Order | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly directionsError = signal('');
  protected readonly routeSummary = signal<RouteResponse | null>(null);
  protected readonly isRouting = signal(false);

  constructor() {
    this.loadOrder();
  }

  ngOnDestroy() {
    this.mapInstance?.remove();
  }

  protected get hasCoordinates(): boolean {
    const order = this.order();
    return Boolean(
      order &&
        Number.isFinite(order.estabelecimento.lat) &&
        Number.isFinite(order.estabelecimento.lng) &&
        Number.isFinite(order.cliente.lat) &&
        Number.isFinite(order.cliente.lng)
    );
  }

  protected statusLabel(status: Order['status']) {
    switch (status) {
      case 'em_entrega':
        return 'In Delivery';
      case 'entregue':
        return 'Delivered';
      default:
        return 'Pending';
    }
  }

  protected formatDistance(distanceMeters: number) {
    return distanceMeters >= 1000
      ? `${(distanceMeters / 1000).toFixed(1)} km`
      : `${Math.round(distanceMeters)} m`;
  }

  protected formatDuration(durationSeconds: number) {
    const totalMinutes = Math.round(durationSeconds / 60);
    if (totalMinutes < 60) {
      return `${totalMinutes} min`;
    }

    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
  }

  private loadOrder() {
    const orderId = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isFinite(orderId)) {
      this.errorMessage.set('Pedido inválido.');
      this.isLoading.set(false);
      return;
    }

    this.ordersService
      .getOrder(orderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order);
          this.isLoading.set(false);
          queueMicrotask(() => this.tryInitializeMap());
        },
        error: () => {
          this.errorMessage.set('Não foi possível carregar o pedido.');
          this.isLoading.set(false);
        }
      });
  }

  private tryInitializeMap() {
    const order = this.order();
    const host = this.mapHost?.nativeElement;

    if (!order || !host || this.mapInstance) {
      return;
    }

    if (!this.hasCoordinates) {
      this.directionsError.set('Esse pedido não possui coordenadas suficientes para montar a rota.');
      return;
    }

    const origin = {
      lat: order.estabelecimento.lat,
      lng: order.estabelecimento.lng
    };
    const destination = {
      lat: order.cliente.lat,
      lng: order.cliente.lng
    };

    this.mapInstance = map(host, {
      zoomControl: true
    });

    tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.mapInstance);

    this.originMarker = marker(origin, {
      icon: this.createMarkerIcon('A', 'route-marker--origin')
    }).addTo(this.mapInstance);

    this.destinationMarker = marker(destination, {
      icon: this.createMarkerIcon('B', 'route-marker--destination')
    }).addTo(this.mapInstance);

    this.mapInstance.fitBounds(latLngBounds([origin, destination]), {
      padding: [32, 32]
    });

    setTimeout(() => this.mapInstance?.invalidateSize(), 0);

    this.loadDirections(origin, destination);
  }

  private loadDirections(origin: RoutePoint, destination: RoutePoint) {
    this.isRouting.set(true);
    this.routingService
      .getRoute(origin, destination)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (route) => {
          this.routeSummary.set(route);
          this.directionsError.set('');
          this.drawRoute(route);
          this.isRouting.set(false);
        },
        error: (error: unknown) => {
          this.isRouting.set(false);
          if (error instanceof HttpErrorResponse && error.status === 0) {
            this.directionsError.set('Não foi possível consultar a rota agora.');
            return;
          }

          this.directionsError.set('A rota não foi encontrada entre os dois pontos.');
        }
      });
  }

  private drawRoute(route: RouteResponse) {
    if (!this.mapInstance) {
      return;
    }

    this.routeLine?.remove();
    this.routeLine = polyline(route.points, {
      color: '#d32f2f',
      weight: 5,
      opacity: 0.9
    }).addTo(this.mapInstance);

    this.mapInstance.fitBounds(this.routeLine.getBounds(), {
      padding: [32, 32]
    });
  }

  private createMarkerIcon(label: string, modifierClass: string): DivIcon {
    return divIcon({
      className: '',
      html: `<span class="route-marker ${modifierClass}">${label}</span>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  }
}
