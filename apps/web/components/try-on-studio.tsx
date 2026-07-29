"use client";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  Check,
  LoaderCircle,
  LockKeyhole,
  Plus,
  RefreshCw,
  Settings2,
  Shirt,
  Sparkles,
  Upload,
} from "lucide-react";
import type {
  AIProviderConfig,
  Avatar,
  Garment,
  Job,
} from "@ready-to-try/contracts";
import { AvatarViewer } from "./avatar-viewer";
import { AISettingsPanel } from "./ai-settings-panel";
import { ResultComparison } from "./result-comparison";
import { api } from "@/lib/api";
import { jobActionCopy, jobStatusCopy } from "@/lib/job-copy";
import { validatePortrait } from "@/lib/validation";

function Status({ job }: { job: Job | null }) {
  if (!job) return null;
  const copy = jobStatusCopy(job);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs ${job.status === "succeeded" ? "bg-emerald-50 text-emerald-700" : job.status === "failed" ? "bg-red-50 text-red-700" : "bg-violet-50 text-violet-700"}`}>
      {job.status === "succeeded"
        ? <Check size={13} />
        : job.status === "failed"
          ? <RefreshCw size={13} />
          : <LoaderCircle size={13} className="animate-spin" />}
      {copy}
    </span>
  );
}

export function TryOnStudio() {
  const [configs, setConfigs] = useState<AIProviderConfig[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [avatar, setAvatar] = useState<Avatar | null>(null);
  const [garments, setGarments] = useState<Garment[]>([]);
  const [selected, setSelected] = useState<Garment | null>(null);
  const [avatarJob, setAvatarJob] = useState<Job | null>(null);
  const [tryOnJob, setTryOnJob] = useState<Job | null>(null);
  const [notice, setNotice] = useState("先配置 AI 服务，然后上传一张光线充足的正面全身照。");
  const [loading, setLoading] = useState(true);
  const [garmentName, setGarmentName] = useState("");
  const [garmentCategory, setGarmentCategory] = useState<Garment["category"]>("tops");
  const [garmentFile, setGarmentFile] = useState<File | null>(null);
  const [garmentBusy, setGarmentBusy] = useState(false);
  const portraitInput = useRef<HTMLInputElement>(null);
  const garmentInput = useRef<HTMLInputElement>(null);

  const tryOnConfigured = configs.some((config) => config.capability === "try_on" && config.active);
  const avatarConfigured = configs.some((config) => config.capability === "avatar_3d" && config.active);
  const modelUrl = avatarJob?.status === "succeeded"
    ? avatarJob.modelUrl
    : avatar?.modelUrl;
  const resultUrl = tryOnJob?.status === "succeeded" ? tryOnJob.resultUrl : null;

  useEffect(() => {
    Promise.all([api.configs(), api.avatars(), api.garments()])
      .then(([configItems, avatarItems, garmentItems]) => {
        setConfigs(configItems);
        setAvatars(avatarItems);
        setAvatar(avatarItems[0] || null);
        setGarments(garmentItems);
        setSelected(garmentItems[0] || null);
        if (!configItems.length) setSettingsOpen(true);
        else setNotice("AI 服务已就绪。上传人物照和服装图即可开始。");
      })
      .catch((error) => setNotice(error instanceof Error ? error.message : "加载工作台失败。"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const active = [avatarJob, tryOnJob].filter(
      (job): job is Job => Boolean(job && ["queued", "processing"].includes(job.status)),
    );
    if (!active.length) return;
    const timer = window.setInterval(async () => {
      for (const pending of active) {
        try {
          const updated = await api.job(pending.id);
          if (updated.kind === "avatar_3d") {
            setAvatarJob(updated);
            if (updated.status === "succeeded" && avatar) {
              setAvatar((current) => current ? { ...current, modelUrl: updated.modelUrl } : current);
              setNotice("3D 数字人已经生成，可以拖拽旋转查看。");
            }
            if (updated.status === "failed") setNotice(updated.error || "3D 数字人生成失败。");
          } else {
            setTryOnJob(updated);
            if (updated.status === "succeeded") setNotice("试穿效果已经生成。");
            if (updated.status === "failed") setNotice(updated.error || "试穿生成失败。");
          }
        } catch (error) {
          setNotice(error instanceof Error ? error.message : "查询任务失败。");
        }
      }
    }, 1800);
    return () => window.clearInterval(timer);
  }, [avatarJob, tryOnJob, avatar]);

  async function uploadPortrait(file: File) {
    const error = validatePortrait(file);
    if (error) return setNotice(error);
    setNotice("正在安全上传照片…");
    setAvatarJob(null);
    setTryOnJob(null);
    try {
      const created = await api.createAvatar(file);
      setAvatar(created);
      setAvatars((items) => [created, ...items]);
      if (!avatarConfigured) {
        setNotice("照片已保存。请配置 3D 数字人服务后开始生成。");
        setSettingsOpen(true);
        return;
      }
      setAvatarJob(await api.generateAvatar(created.id));
      setNotice("照片已上传，3D 数字人正在生成。你可以继续添加服装。");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "上传失败，请重试。");
    }
  }

  async function generateAvatar() {
    if (!avatar) return setNotice("请先上传人物照片。");
    if (!avatarConfigured) {
      setSettingsOpen(true);
      return setNotice("请先配置 3D 数字人服务。");
    }
    try {
      setAvatarJob(await api.generateAvatar(avatar.id));
      setNotice("3D 数字人正在生成，请稍候。");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "数字人任务创建失败。");
    }
  }

  async function addGarment() {
    if (!garmentFile) return setNotice("请选择一张服装平铺图或商品图。");
    if (!garmentName.trim()) return setNotice("请填写服装名称。");
    setGarmentBusy(true);
    try {
      const created = await api.createGarment(
        garmentFile,
        garmentName.trim(),
        garmentCategory,
      );
      setGarments((items) => [created, ...items]);
      setSelected(created);
      setGarmentFile(null);
      setGarmentName("");
      if (garmentInput.current) garmentInput.current.value = "";
      setNotice("服装已加入衣橱，可以生成试穿效果。");
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "服装上传失败。");
    } finally {
      setGarmentBusy(false);
    }
  }

  async function startTryOn() {
    if (!avatar) return setNotice("请先上传人物照片。");
    if (!selected) return setNotice("请先添加并选择一件服装。");
    if (!tryOnConfigured) {
      setSettingsOpen(true);
      return setNotice("请先配置虚拟试衣服务。");
    }
    setNotice(`正在为你试穿「${selected.name}」…`);
    try {
      setTryOnJob(await api.createTryOn(avatar.id, selected.id));
    } catch (reason) {
      setNotice(reason instanceof Error ? reason.message : "试穿任务创建失败。");
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f7fb] text-[#1e1b2e]">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#6d4aff] text-lg font-semibold text-white">M</div>
          <div>
            <p className="font-semibold tracking-tight">马上试衣</p>
            <p className="text-xs text-slate-500">Ready to Try</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 text-xs text-slate-500 sm:flex">
            <LockKeyhole size={14} />素材默认 24 小时后清理
          </div>
          <button onClick={() => setSettingsOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-[#d8d1ff] bg-white px-3 py-2 text-sm font-medium text-[#5c3ce1] shadow-sm hover:bg-[#f5f2ff]">
            <Settings2 size={16} />AI 设置
            <span className={`h-2 w-2 rounded-full ${tryOnConfigured && avatarConfigured ? "bg-emerald-500" : "bg-amber-400"}`} />
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 pb-12 sm:px-8">
        <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="mb-2 text-sm font-medium text-[#6d4aff]">AI DIGITAL FITTING ROOM</p>
            <h1 className="text-4xl font-semibold tracking-[-0.045em] sm:text-5xl">
              先看见自己，<span className="text-[#6d4aff]">再决定穿什么。</span>
            </h1>
            <p className="mt-4 text-base leading-7 text-slate-600">
              上传人物照和服装图，用你自己的 AI 服务生成真实试穿效果与可旋转 3D 数字人。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button onClick={() => { setSettingsOpen(true); }} className={`rounded-xl border px-3 py-2.5 text-left ${tryOnConfigured ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
              <span className="block font-semibold">虚拟试衣</span>
              <span className="mt-0.5 block">{tryOnConfigured ? "已连接" : "待配置"}</span>
            </button>
            <button onClick={() => { setSettingsOpen(true); }} className={`rounded-xl border px-3 py-2.5 text-left ${avatarConfigured ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-200 bg-amber-50 text-amber-700"}`}>
              <span className="block font-semibold">3D 数字人</span>
              <span className="mt-0.5 block">{avatarConfigured ? "已连接" : "待配置"}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-[0.86fr_1.28fr_0.86fr]">
          <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold">1. 创建数字人</h2>
              <Status job={avatarJob} />
            </div>
            <button onClick={() => portraitInput.current?.click()} className="group grid min-h-48 w-full place-items-center overflow-hidden rounded-2xl border border-dashed border-[#c9c0fc] bg-[#f8f6ff] p-3 text-center transition hover:border-[#6d4aff] hover:bg-[#f2efff]">
              {avatar?.sourceUrl ? (
                <img src={avatar.sourceUrl} alt="已上传的人物照片" className="h-44 w-full rounded-xl object-cover" />
              ) : (
                <div>
                  <Upload className="mx-auto mb-3 text-[#6d4aff]" />
                  <p className="font-medium">上传正面全身照片</p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">站立、无遮挡、光线均匀<br />JPG / PNG / WebP，最大 10 MB</p>
                </div>
              )}
            </button>
            <input ref={portraitInput} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadPortrait(file);
              event.currentTarget.value = "";
            }} />
            {avatars.length > 1 && (
              <select value={avatar?.id || ""} onChange={(event) => {
                const next = avatars.find((item) => item.id === event.target.value) || null;
                setAvatar(next);
                setAvatarJob(null);
              }} className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
                {avatars.map((item, index) => <option key={item.id} value={item.id}>{item.name} {index ? `#${avatars.length - index}` : "· 最新"}</option>)}
              </select>
            )}
            <button disabled={!avatar || avatarJob?.status === "processing"} onClick={() => void generateAvatar()} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#6d4aff] px-3 py-2.5 text-sm font-medium text-[#6d4aff] disabled:border-slate-200 disabled:text-slate-400">
              <Box size={16} />{jobActionCopy(avatarJob, avatar?.modelUrl ? "重新生成 3D" : "生成 3D 数字人")}
            </button>
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">{loading ? "正在加载工作台…" : notice}</p>
            <p className="mt-4 text-[11px] leading-5 text-slate-400">继续即表示你拥有照片使用权，并同意将素材发送给所选 AI 服务商处理。</p>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="font-semibold">2. 旋转查看</h2>
                <p className="mt-1 text-xs text-slate-500">{modelUrl ? "AI 生成的 GLB 数字人" : "等待生成 3D 模型"}</p>
              </div>
              <Sparkles size={18} className="text-[#6d4aff]" />
            </div>
            <AvatarViewer garmentColor={selected?.color || "#6d4aff"} ready={Boolean(avatar)} modelUrl={modelUrl || null} />
            <div className="mt-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{selected?.name || "尚未选择服装"}</p>
                <p className="mt-1 text-xs text-slate-500">{selected ? "AI 写实试穿" : "请在右侧添加服装"}</p>
              </div>
              <button disabled={!avatar || !selected || tryOnJob?.status === "processing"} onClick={() => void startTryOn()} className="shrink-0 rounded-xl bg-[#6d4aff] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#5a38e7] disabled:cursor-not-allowed disabled:bg-slate-300">
                {jobActionCopy(tryOnJob, "生成试穿效果")}
              </button>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium">写实试穿结果</p>
                <Status job={tryOnJob} />
              </div>
              {resultUrl ? (
                <ResultComparison beforeUrl={avatar?.sourceUrl || ""} afterUrl={resultUrl} />
              ) : (
                <div className="grid h-36 place-items-center rounded-2xl bg-slate-50 text-center text-xs leading-5 text-slate-400">上传人物与服装后生成<br />结果会显示在这里</div>
              )}
            </div>
          </section>

          <section className="rounded-[28px] border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold">3. 我的衣橱</h2>
              <Shirt size={18} className="text-[#6d4aff]" />
            </div>
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-3">
              <input value={garmentName} onChange={(event) => setGarmentName(event.target.value)} placeholder="服装名称，例如：黑色西装" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#6d4aff]" />
              <select value={garmentCategory} onChange={(event) => setGarmentCategory(event.target.value as Garment["category"])} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm">
                <option value="tops">上装</option>
                <option value="dresses">连衣裙</option>
                <option value="outerwear">外套</option>
              </select>
              <button onClick={() => garmentInput.current?.click()} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600">
                <Upload size={15} />{garmentFile ? garmentFile.name : "选择服装图片"}
              </button>
              <input ref={garmentInput} className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                const file = event.target.files?.[0] || null;
                setGarmentFile(file);
                if (file && !garmentName) setGarmentName(file.name.replace(/\.[^.]+$/, ""));
              }} />
              <button disabled={garmentBusy} onClick={() => void addGarment()} className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#242033] px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50">
                {garmentBusy ? <LoaderCircle size={15} className="animate-spin" /> : <Plus size={15} />}加入衣橱
              </button>
            </div>
            <div className="mt-4 max-h-[370px] space-y-3 overflow-y-auto pr-1">
              {garments.map((garment) => (
                <button key={garment.id} onClick={() => setSelected(garment)} className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${selected?.id === garment.id ? "border-[#6d4aff] bg-[#f7f5ff]" : "border-slate-100 hover:border-slate-300"}`}>
                  <img src={garment.imageUrl} alt={garment.name} className="h-16 w-14 rounded-xl bg-slate-100 object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{garment.name}</span>
                    <span className="mt-1 block text-xs text-slate-500">{garment.category === "tops" ? "上装" : garment.category === "dresses" ? "连衣裙" : "外套"}</span>
                  </span>
                  {selected?.id === garment.id && <Check size={16} className="text-[#6d4aff]" />}
                </button>
              ))}
              {!garments.length && <div className="grid h-28 place-items-center rounded-2xl bg-slate-50 text-center text-xs leading-5 text-slate-400">衣橱还是空的<br />先上传一张服装商品图</div>}
            </div>
          </section>
        </div>
        <p className="mt-6 text-center text-xs text-slate-400">AI 生成结果仅作视觉参考，不代表实际尺码、面料垂感或合身度。</p>
      </section>

      <AISettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} onConfigured={(items) => {
        setConfigs(items);
        if (items.some((config) => config.capability === "try_on" && config.active) && items.some((config) => config.capability === "avatar_3d" && config.active)) {
          setNotice("AI 服务配置完成，可以开始创建数字人和试穿。");
        }
      }} />
    </main>
  );
}
