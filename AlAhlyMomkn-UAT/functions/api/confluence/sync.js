import { handleSync } from '../../../_shared/confluence.js';

export async function onRequestPost(context) {
  return handleSync(context.request, context.env);
}
