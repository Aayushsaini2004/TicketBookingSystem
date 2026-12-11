import { connectDatabase, PORTS, requiredEnv, serviceUrl } from '@tbs/shared';
import { createAiApp } from './app.ts';
import { httpCatalog } from './catalog.ts';
import { claudeExtractor } from './claude.ts';
import { rulesExtractor, withFallback } from './extractor.ts';

// Without an API key the assistant still works, using simple rules.
const extractor = process.env.ANTHROPIC_API_KEY ? withFallback(claudeExtractor(), rulesExtractor()) : rulesExtractor();

const db = await connectDatabase('tbs_ai');
createAiApp({
  db,
  jwtSecret: requiredEnv('JWT_SECRET'),
  extractor,
  catalog: httpCatalog(serviceUrl('events'), serviceUrl('bookings')),
}).listen(PORTS.ai, () => console.log(`ai :${PORTS.ai} (${extractor.source})`));
