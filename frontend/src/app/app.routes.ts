import { Routes } from '@angular/router';

import { OrderListPageComponent } from './pages/order-list-page.component';
import { OrderMapPageComponent } from './pages/order-map-page.component';

export const routes: Routes = [
  {
    path: '',
    component: OrderListPageComponent
  },
  {
    path: 'pedidos/:id',
    component: OrderMapPageComponent
  },
  {
    path: '**',
    redirectTo: ''
  }
];
