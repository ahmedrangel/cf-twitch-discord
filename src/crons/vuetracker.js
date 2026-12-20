import { $fetch } from "ofetch";
import { defaultRetry } from "../utils/helpers";

export const vueTrackerUpdate = async (env) => {
  const { slug, input_url, updated_at } = await env.VueTracker.prepare("SELECT slug, input_url, updated_at FROM sites ORDER BY updated_at ASC LIMIT 1").first();
  const today = Date.now();
  const diff = today - updated_at;
  if (diff < 1 * 24 * 60 * 60 * 1000) {
    console.info(`${input_url} is up to date`);
    return;
  }
  console.info(`${input_url} is outdated, updating...`);
  const data = await $fetch.raw("https://vuetracker.pages.dev/api/lookup", {
    query: { url: input_url },
    retryStatusCodes: [422],
    ...defaultRetry
  }).catch((error) => {
    if (error?.status === 422) {
      return { status: error.status, _data: error.data };
    }
    throw error;
  });
  if (data?.status === 422 || (data?._data?.slug && slug !== data._data.slug)) {
    await env.VueTracker.prepare("DELETE FROM sites WHERE slug = ?").bind(slug).run();
  }
  return data?._data;
};