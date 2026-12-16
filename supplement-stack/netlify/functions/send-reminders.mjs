import { getStore } from '@netlify/blobs';
import { dispatch } from '../lib/delivery.mjs';
export default async function run() {
  await dispatch(getStore({ name: 'phone-reminders-v1', consistency: 'strong' }), new Date());
}
