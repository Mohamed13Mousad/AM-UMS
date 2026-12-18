import { handleBulkAi } from '../../_shared/bulk_ai.js';

export async function onRequestPost(context) {
  return handleBulkAi(context.request, context.env);
}
