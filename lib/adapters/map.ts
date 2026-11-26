export type RoutePoint = { lat: number; lon: number };

export type RenderedRoute = {
  viewBox: string;
  path: string;
  start: { x: number; y: number } | null;
  end: { x: number; y: number } | null;
  hasRoute: boolean;
};

export interface MapAdapter {
  readonly name: string;
  renderRoute(points: RoutePoint[]): RenderedRoute;
}

export class StaticSvgMapAdapter implements MapAdapter {
  readonly name = "static-svg";
  private readonly width = 640;
  private readonly height = 260;
  private readonly padding = 22;

  renderRoute(points: RoutePoint[]): RenderedRoute {
    if (points.length < 2) {
      return {
        viewBox: `0 0 ${this.width} ${this.height}`,
        path: "",
        start: null,
        end: null,
        hasRoute: false,
      };
    }

    const lons = points.map((point) => point.lon);
    const lats = points.map((point) => point.lat);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const lonRange = Math.max(maxLon - minLon, 0.0002);
    const latRange = Math.max(maxLat - minLat, 0.0002);
    const cosLat = Math.cos(((minLat + maxLat) / 2) * (Math.PI / 180));
    const scale = Math.min(
      (this.width - 2 * this.padding) / (lonRange * Math.max(cosLat, 0.2)),
      (this.height - 2 * this.padding) / latRange,
    );
    const offsetX = (this.width - lonRange * cosLat * scale) / 2;
    const offsetY = (this.height - latRange * scale) / 2;

    const projected = points.map((point) => ({
      x: offsetX + (point.lon - minLon) * cosLat * scale,
      y: this.height - offsetY - (point.lat - minLat) * scale,
    }));

    const path = projected
      .map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`)
      .join(" ");

    return {
      viewBox: `0 0 ${this.width} ${this.height}`,
      path,
      start: projected[0],
      end: projected[projected.length - 1],
      hasRoute: true,
    };
  }
}

let adapter: MapAdapter = new StaticSvgMapAdapter();

export function getMapAdapter(): MapAdapter {
  return adapter;
}

export function setMapAdapter(next: MapAdapter): void {
  adapter = next;
}
