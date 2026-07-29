"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Download, LoaderCircle, LockKeyhole, RefreshCw, Sparkles, Upload } from "lucide-react";
import type { Garment, Job } from "@ready-to-try/contracts";
import { AvatarViewer } from "./avatar-viewer";
import { api } from "@/lib/api";
import { validatePortrait } from "@/lib/validation";

const fallbacks: Garment[] = [
  { id: "linen-shirt", name: "云雾亚麻衬衫", category: "tops", imageUrl: "", color: "#efe6d6" },
  { id: "midnight-dress", name: "午夜丝绒连衣裙", category: "dresses", imageUrl: "", color: "#342645" },
  { id: "cobalt-jacket", name: "钴蓝短款夹克", category: "outerwear", imageUrl: "", color: "#225cc8" },
];

function Status({ job }: { job: Job | null }) {
  if (!job) return null;
  const copy = job.status === "succeeded" ? "生成完成" : job.status === "failed" ? "生成失败" : job.status === "processing" ? "正在生成" : "正在排队";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs ${job.status === "succeeded" ? "bg-emerald-50 text-emerald-700" : job.status === "failed" ? "bg-red-50 text-red-700" : "bg-violet-50 text-violet-700"}`}>
    {job.status === "succeeded" ? <Check size={13} /> : job.status === "failed" ? <RefreshCw size={13} /> : <LoaderCircle size={13} className="animate-spin" />}{copy}
  </span>;
}

export function TryOnStudio() {
  const [garments, setGarments] = useState<Garment[]>(fallbacks);
  const [selected, setSelected] = useState<Garment>(fallbacks[0]);
  const [avatarId, setAvatarId] = useState<string | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [avatarJob, setAvatarJob] = useState<Job | null>(null);
  const [tryOnJob, setTryOnJob] = useState<Job | null>(null);
  const [notice, setNotice] = useState("预览站：上传照片只在当前浏览器中使用，不会发送到服务器。");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => { api.garments().then((items) => { if (items.length) { setGarments(items); setSelected(items[0]); } }).catch(() => undefined); }, []);
  useEffect(() => {
    const active = [avatarJob, tryOnJob].filter((job): job is Job => !!job && ["queued", "processing"].includes(job.status));
    if (!active.length) return;
    const timer = window.setInterval(async () => {
      for (const pending of active) {
        try { const updated = await api.job(pending.id); if (updated.kind === "avatar_3d") setAvatarJob(updated); else setTryOnJob(updated); } catch { /* retain latest visible state */ }
      }
    }, 900);
    return () => window.clearInterval(timer);
  }, [avatarJob, tryOnJob]);

  async function upload(file: File) {
    const error = validatePortrait(file); if (error) return setNotice(error);
    setNotice("正在安全上传照片…"); setTryOnJob(null); setAvatarJob(null);
    try {
      const avatar = await api.createAvatar(file); setAvatarId(avatar.id); setSourceUrl(avatar.sourceUrl);
      const job = await api.generateAvatar(avatar.id); setAvatarJob(job); setNotice("数字人正在生成，完成后即可开始试穿。");
    } catch (reason) { setNotice(reason instanceof Error ? reason.message : "上传失败，请重试。"); }
  }

  async function startTryOn() {
    if (!avatarId || avatarJob?.status !== "succeeded") return setNotice("请先完成数字人生成。");
    setNotice(`正在为你试穿「${selected.name}」…`);
    try { setTryOnJob(await api.createTryOn(avatarId, selected.id)); } catch (reason) { setNotice(reason instanceof Error ? reason.message : "试穿任务创建失败。"); }
  }

  const resultUrl = tryOnJob?.status === "succeeded" ? tryOnJob.resultUrl : null;
  return <main className="min-h-screen bg-[#f8f7fb] text-[#1e1b2e]">
    <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8"><div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#6d4aff] text-lg text-white">M</div><div><p className="font-semibold tracking-tight">马上试衣</p><p className="text-xs text-slate-500">Ready to Try</p></div></div><div className="flex items-center gap-2 text-xs text-slate-500"><LockKeyhole size={14} />你的照片仅用于本次生成</div></header>
    <section className="mx-auto max-w-7xl px-5 pb-12 sm:px-8"><div className="mb-8 max-w-2xl"><p className="mb-2 text-sm font-medium text-[#6d4aff]">AI DIGITAL FITTING ROOM</p><h1 className="text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">先看见自己，<span className="text-[#6d4aff]">再决定穿什么。</span></h1><p className="mt-4 text-base leading-7 text-slate-600">上传一张正面全身照，创建你的展示级数字人，并用 AI 生成服装上身的视觉参考。</p></div>
      <div className="grid gap-6 xl:grid-cols-[0.86fr_1.28fr_0.86fr]">
        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center justify-between"><h2 className="font-semibold">1. 创建数字人</h2><Status job={avatarJob} /></div>
          <button onClick={() => fileInput.current?.click()} className="group grid w-full min-h-52 place-items-center rounded-2xl border border-dashed border-[#c9c0fc] bg-[#f8f6ff] p-5 text-center transition hover:border-[#6d4aff] hover:bg-[#f2efff]"><div><Upload className="mx-auto mb-3 text-[#6d4aff]" /><p className="font-medium">上传全身照片</p><p className="mt-2 text-xs leading-5 text-slate-500">正面、站立、光线均匀<br />JPG / PNG / WebP，最大 10 MB</p></div></button>
          <input ref={fileInput} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); event.currentTarget.value = ""; }} />
          {sourceUrl && <div className="mt-4 overflow-hidden rounded-2xl bg-slate-100"><img src={sourceUrl} alt="上传的人物照片" className="h-44 w-full object-cover" /></div>}
          <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-500">{notice}</p>
          <p className="mt-4 text-[11px] leading-5 text-slate-400">继续即表示你同意我们处理你的肖像用于生成。原始素材和结果默认 24 小时后清理。</p>
        </section>
        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center justify-between"><div><h2 className="font-semibold">2. 旋转查看</h2><p className="mt-1 text-xs text-slate-500">展示级 3D 数字人</p></div><Sparkles size={18} className="text-[#6d4aff]" /></div><AvatarViewer garmentColor={selected.color} ready={avatarJob?.status === "succeeded"} />
          <div className="mt-5 flex items-center justify-between"><div><p className="text-sm font-medium">{selected.name}</p><p className="mt-1 text-xs text-slate-500">{selected.glbUrl ? "含 3D 服装资产" : "AI 试穿图预览"}</p></div><button disabled={!avatarId || avatarJob?.status !== "succeeded"} onClick={() => void startTryOn()} className="rounded-xl bg-[#6d4aff] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#5a38e7] disabled:cursor-not-allowed disabled:bg-slate-300">生成试穿效果</button></div>
        </section>
        <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-5 flex items-center justify-between"><h2 className="font-semibold">3. 选择服装</h2><Status job={tryOnJob} /></div>
          <div className="space-y-3">{garments.map((garment) => <button key={garment.id} onClick={() => setSelected(garment)} className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${selected.id === garment.id ? "border-[#6d4aff] bg-[#f7f5ff]" : "border-slate-100 hover:border-slate-300"}`}><span className="h-14 w-12 rounded-xl" style={{ background: `linear-gradient(145deg, ${garment.color}, #ffffff)` }} /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{garment.name}</span><span className="mt-1 block text-xs text-slate-500">{garment.category === "tops" ? "上装" : garment.category === "dresses" ? "连衣裙" : "外套"}</span></span>{selected.id === garment.id && <Check size={16} className="text-[#6d4aff]" />}</button>)}</div>
          <div className="mt-6 border-t border-slate-100 pt-5"><p className="mb-3 text-sm font-medium">试穿效果</p>{resultUrl ? <a href={resultUrl} target="_blank" className="group block overflow-hidden rounded-2xl bg-slate-100"><img src={resultUrl} alt="AI 试穿效果" className="h-48 w-full object-cover transition group-hover:scale-[1.02]" /><span className="flex items-center justify-between p-3 text-xs text-slate-600">AI 视觉参考 <Download size={14} /></span></a> : <div className="grid h-48 place-items-center rounded-2xl bg-slate-50 text-center text-xs leading-5 text-slate-400">选择服装并生成<br />即可在这里查看效果</div>}</div>
        </section>
      </div><p className="mt-6 text-center text-xs text-slate-400">AI 生成结果仅作视觉参考，不代表实际尺码、面料垂感或合身度。</p>
    </section>
  </main>;
}
