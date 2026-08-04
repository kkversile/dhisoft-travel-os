// The original monolithic service has been split into modules/auth and modules/travel.
export class AppService {
  health() { return { status: 'ok' as const, service: 'dhisoft-travel-os-backend' }; }
}
