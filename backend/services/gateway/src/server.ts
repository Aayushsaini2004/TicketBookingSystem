import { PORTS, serviceUrl } from '@tbs/shared';
import { createGatewayApp } from './app.ts';

createGatewayApp({
  auth: serviceUrl('auth'),
  events: serviceUrl('events'),
  bookings: serviceUrl('bookings'),
  ai: serviceUrl('ai'),
}).listen(PORTS.gateway, () => console.log(`gateway :${PORTS.gateway}`));
