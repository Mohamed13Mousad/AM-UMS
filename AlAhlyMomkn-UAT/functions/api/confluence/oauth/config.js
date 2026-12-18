import { handleOAuthConfig } from '../../../../_shared/confluence.js';

export async function onRequestGet(context) {
  return handleOAuthConfig(context.env);
}
