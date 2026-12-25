export type UpdateStatus = {
  message: string;
  percent?: number;
};
export type Report = (status: UpdateStatus) => void;

export function downloadStatus(received: number, total: number): UpdateStatus {
  const percent =
    total > 0 && Number.isFinite(received / total)
      ? Math.min(100, Math.max(0, Math.floor((received / total) * 100)))
      : undefined;
  return { message: "正在下载更新", percent };
}

// Release the launch screen even if the network stalls. The SDK keeps syncing.
export function startLaunchUpdate(
  sync: (report: Report) => Promise<void> | undefined,
  render: Report,
  finish: () => void,
) {
  let closed = false;
  let resultTimer: ReturnType<typeof setTimeout> | undefined;
  const close = () => {
    closed = true;
    clearTimeout(deadline);
    clearTimeout(resultTimer);
  };
  const done = () => {
    if (closed) return;
    close();
    finish();
  };
  const deadline = setTimeout(done, 4000);
  const report: Report = (status) => {
    if (!closed) render(status);
  };
  const task = sync(report);
  if (!task) done();
  else
    void task
      .catch(() => report({ message: "更新暂不可用，继续使用当前版本" }))
      .then(() => {
        if (!closed) resultTimer = setTimeout(done, 650);
      });
  return close;
}
