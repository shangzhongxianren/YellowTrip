export type UpdateStatus = { percent: number };
export type Report = (status: UpdateStatus) => void;

export function downloadStatus(received: number, total: number): UpdateStatus {
  const percent =
    total > 0 && Number.isFinite(received / total)
      ? Math.min(100, Math.max(0, Math.floor((received / total) * 100)))
      : 0;
  return { percent };
}

// Only the launch screen may reload JS. A slow sync can finish in the
// background, but must never interrupt someone already using the app.
export function startLaunchUpdate(
  sync: (
    report: Report,
  ) =>
    | Promise<void | "ready" | ((stillLaunching: () => boolean) => void)>
    | undefined,
  render: Report,
  finish: () => void,
) {
  let closed = false;
  let deadline: ReturnType<typeof setTimeout>;
  const close = () => {
    closed = true;
    clearTimeout(deadline);
    clearTimeout(limit);
  };
  const done = () => {
    if (closed) return;
    close();
    finish();
  };
  const wait = (ms: number) => {
    clearTimeout(deadline);
    deadline = setTimeout(done, ms);
  };
  const report: Report = (status) => {
    if (closed) return;
    wait(15000);
    render(status);
  };
  const limit = setTimeout(done, 60000);
  wait(8000);
  const task = sync(report);
  if (!task) done();
  else
    void task
      .then((reload) => {
        if (closed) return;
        if (typeof reload !== "function") return done();
        clearTimeout(limit);
        render({ percent: 100 });
        wait(5000); // Fall through if the native runtime cannot reload.
        return reload(() => !closed);
      })
      .catch(done);
  return close;
}
