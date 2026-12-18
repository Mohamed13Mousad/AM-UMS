import { handleOAuthCallback } from '../../../../_shared/confluence.js';

export async function onRequestGet(context) {
  return handleOAuthCallback(context.request, context.env);
}
