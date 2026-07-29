import { describe, expect, it } from "vitest";
import type { Job } from "@ready-to-try/contracts";
import { jobActionCopy, jobStatusCopy } from "./job-copy";

const job = (status: Job["status"], progress?: number): Job => ({
  id: "job-1",
  kind: "try_on",
  status,
  progress,
});

describe("job copy", () => {
  it("shows queued and numerical progress states", () => {
    expect(jobStatusCopy(job("queued"))).toBe("任务排队中");
    expect(jobStatusCopy(job("processing", 46.6))).toBe("生成中 47%");
  });

  it("turns a failed action into an explicit retry", () => {
    expect(jobActionCopy(job("failed"), "生成试穿效果")).toBe("重试生成");
    expect(jobActionCopy(job("processing"), "生成试穿效果")).toBe("生成试穿效果");
  });
});
