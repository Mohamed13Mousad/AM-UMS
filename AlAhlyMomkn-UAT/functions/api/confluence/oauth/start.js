import { handleOAuthStart } from '../../../../_shared/confluence.js';

export async function onRequestGet(context) {
  return handleOAuthStart(context.request, context.env);
}
