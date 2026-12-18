import { handleVerify } from '../../../_shared/confluence.js';

export async function onRequestPost(context) {
  return handleVerify(context.request, context.env);
}
