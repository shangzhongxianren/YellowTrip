import { DurableObject } from "cloudflare:workers";
import { processNext } from "./jobs.mjs";
export default {
  async scheduled(_, env) {
    await env.ENCODER.getByName("dev").tick();
  },
};

export class VideoProcessor extends DurableObject {
  busy = false;
  async alarm() {
    await this.tick();
  }
  async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      await processNext(this.env, this.ctx.container, this.ctx.storage);
    } finally {
      this.busy = false;
    }
  }
}
