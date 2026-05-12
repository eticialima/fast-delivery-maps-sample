import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';

export interface RoutePoint {
  lat: number;
  lng: number;
}

export interface RouteResponse {
  distanceMeters: number;
  durationSeconds: number;
  points: RoutePoint[];
}

interface OsrmRouteResponse {
  code: string;
  routes: Array<{
    distance: number;
    duration: number;
    geometry: {
      coordinates: [number, number][];
    };
  }>;
}

@Injectable({ providedIn: 'root' })
export class RoutingService {
  private readonly http = inject(HttpClient);

  getRoute(origin: RoutePoint, destination: RoutePoint) {
    const url =
      'https://router.project-osrm.org/route/v1/driving/' +
      `${origin.lng},${origin.lat};${destination.lng},${destination.lat}` +
      '?overview=full&geometries=geojson';

    return this.http.get<OsrmRouteResponse>(url).pipe(
      map((response) => {
        if (response.code !== 'Ok' || response.routes.length === 0) {
          throw new Error('Rota não encontrada');
        }

        const route = response.routes[0];
        return {
          distanceMeters: route.distance,
          durationSeconds: route.duration,
          points: route.geometry.coordinates.map(([lng, lat]) => ({ lat, lng }))
        } satisfies RouteResponse;
      })
    );
  }
}
